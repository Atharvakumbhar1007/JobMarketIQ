import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.services.live_jobs import SourceError, fetch_jobs, normalize_jobs
from backend.routers import live_jobs

ROW = {"id": 123, "title": "Junior Python Developer", "location": {"name": "Pune"},
       "absolute_url": "https://example.com/jobs/123", "updated_at": "2026-12-10T12:00:00Z"}


def test_feed_and_deduplication():
    def handler(request):
        assert str(request.url) == "https://boards-api.greenhouse.io/v1/boards/demo/jobs?content=true"
        return httpx.Response(200, json={"jobs": [ROW, ROW]})
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        results = fetch_jobs("demo", client)
    assert len(results) == 1
    assert results[0]["application_link_verified"] is False
    assert results[0]["synthetic"] is False
    assert results[0]["source_status"] == "published_in_feed"


def test_invalid_links_and_missing_fields():
    jobs = normalize_jobs({"jobs": [dict(ROW, absolute_url="javascript:alert(1)"), {},
                                  dict(ROW, absolute_url="https://user:pass@example.com/"), ROW]}, "demo", "now")
    assert len(jobs) == 1


@pytest.mark.parametrize("status", [302, 404, 429, 500])
def test_upstream_failures(status):
    with httpx.Client(transport=httpx.MockTransport(lambda _: httpx.Response(status))) as client:
        with pytest.raises(SourceError):
            fetch_jobs("demo", client)


def test_bad_board():
    with httpx.Client(transport=httpx.MockTransport(lambda _: pytest.fail("network not allowed"))) as client:
        with pytest.raises(ValueError):
            fetch_jobs("../../private", client)


@pytest.fixture
def api():
    app = FastAPI()
    app.include_router(live_jobs.router)
    return TestClient(app)


def test_missing_config(api, monkeypatch):
    monkeypatch.delenv("JOBMARKETIQ_GREENHOUSE_BOARDS", raising=False)
    assert api.get("/api/live-jobs", params={"board": "demo"}).status_code == 503


def test_unconfigured_board(api, monkeypatch):
    monkeypatch.setenv("JOBMARKETIQ_GREENHOUSE_BOARDS", "demo")
    assert api.get("/api/live-jobs", params={"board": "other"}).status_code == 400
    assert api.get("/api/live-jobs/boards").json() == {"boards": ["demo"]}


def test_filter(api, monkeypatch):
    monkeypatch.setenv("JOBMARKETIQ_GREENHOUSE_BOARDS", "demo")
    monkeypatch.setattr(live_jobs, "fetch_jobs", lambda *_: normalize_jobs({"jobs": [ROW]}, "demo", "now"))
    r = api.get("/api/live-jobs", params={"board": "demo", "title": "python", "location": "pune"})
    assert r.status_code == 200 and r.json()["total"] == 1
    assert api.get("/api/live-jobs", params={"board": "demo", "location": "Mumbai"}).json()["total"] == 0
