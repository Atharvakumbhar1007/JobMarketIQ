from fastapi.testclient import TestClient
from backend.main import app

def test_app_health_and_routes():
    client = TestClient(app)
    assert client.get("/health").json() == {"status":"ok"}
    paths = client.get("/openapi.json").json()["paths"]
    for path in ("/api/jobs","/api/live-jobs","/api/resume/analyze","/api/career/search","/api/career/draft"):
        assert path in paths

def test_untrusted_cors_origin_not_allowed():
    response = TestClient(app).options("/api/career/draft",headers={"Origin":"https://untrusted.example","Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type"})
    assert response.status_code == 400
    assert "access-control-allow-origin" not in response.headers
