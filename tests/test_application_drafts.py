import json
import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from backend.routers.career import router
from backend.services.application_drafts import template_draft, ai_draft, DraftError

def test_template_orders_only_reviewed_skills():
    result = template_draft("Engineer", ["Java","Python","Java"], ["Python","Docker"])
    assert result["resume_skill_order"] == ["Python","Java"]
    assert "Docker" not in result["cover_letter"]
    assert result["requires_review"] is True and result["method"] == "template"

def test_ai_requires_configuration(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    with pytest.raises(DraftError):
        ai_draft("Engineer", [], [])

def test_ai_opt_in_mock(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    monkeypatch.setenv("JOBMARKETIQ_DRAFT_MODEL", "test-model")
    def handler(req):
        body = json.loads(req.content)
        assert req.url.host == "api.openai.com"
        assert body["store"] is False
        assert json.loads(body["input"])["confirmed_skills"] == ["Java"]
        return httpx.Response(200,json={"status":"completed","output":[{"type":"message","content":[{"type":"output_text","text":json.dumps({"cover_letter":"Draft","outreach":"Message"})}]}]})
    with httpx.Client(transport=httpx.MockTransport(handler)) as c:
        result = ai_draft("Engineer",["Java"],[],client=c)
    assert result["method"] == "ai_unverified" and result["requires_review"]

def test_unknown_skills_rejected():
    app = FastAPI()
    app.include_router(router)
    client = TestClient(app)
    response = client.post("/api/career/draft",json={"title":"Engineer","skills":["unknown-skill"]})
    assert response.status_code == 422

def test_template_endpoint():
    app = FastAPI()
    app.include_router(router)
    response = TestClient(app).post("/api/career/draft",json={"title":"Engineer","skills":["Java"]})
    assert response.status_code == 200 and response.json()["requires_review"]
