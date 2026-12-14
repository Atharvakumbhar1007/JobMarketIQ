"""Public portfolio preview; sensitive and external-call routes are deliberately absent."""
from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from backend.routers import jobs, skills, salary, analytics

app = FastAPI(title="JobMarketIQ public preview", docs_url=None, redoc_url=None, openapi_url=None)
for router in (jobs.router, skills.router, salary.router, analytics.router):
    app.include_router(router)

@app.get("/health")
def health():
    return {"status": "ok", "mode": "public_preview"}

# Static files are mounted last so API routes take priority.
# Only the built frontend directory is served, never repository files.
dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
app.mount("/", StaticFiles(directory=dist, html=True, check_dir=False), name="frontend")
