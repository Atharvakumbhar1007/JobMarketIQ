"""
main.py
--------
FastAPI application entry point for JobMarketIQ.
"""

import sys
import os
from pathlib import Path

# Add project root to path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.routers import jobs, skills, salary, analytics, live_jobs, resume, career

# ============================================================
# App configuration
# ============================================================

app = FastAPI(
    title="JobMarketIQ API",
    description="AI-powered Job Market & Salary Intelligence Platform",
    version="2.0.0-dev",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ============================================================
# CORS — explicit trusted frontend origins only
# ============================================================

origins = [value.strip() for value in os.getenv(
    "JOBMARKETIQ_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",") if value.strip()]
if "*" in origins:
    raise RuntimeError("Wildcard CORS is not supported")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)

# ============================================================
# Routers
# ============================================================

app.include_router(jobs.router)
app.include_router(skills.router)
app.include_router(salary.router)
app.include_router(analytics.router)
app.include_router(live_jobs.router)
app.include_router(resume.router)
app.include_router(career.router)


# ============================================================
# Health check
# ============================================================

@app.get("/", tags=["health"])
def root():
    return {
        "service": "JobMarketIQ API",
        "status": "running",
        "version": "2.0.0-dev",
        "docs": "/docs",
    }


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}
