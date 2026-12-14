"""Separate live vacancy endpoint; existing analytics remain unchanged."""
import os

import httpx
from fastapi import APIRouter, HTTPException, Query

from backend.services.live_jobs import SourceError, fetch_jobs, valid_board

router = APIRouter(prefix="/api/live-jobs", tags=["live-jobs"])


def configured_boards():
    return {b.strip() for b in os.getenv("JOBMARKETIQ_GREENHOUSE_BOARDS", "").split(",") if valid_board(b.strip())}


@router.get("/boards")
def boards():
    return {"boards": sorted(configured_boards())}


@router.get("")
def list_live_jobs(board: str = Query(..., min_length=1, max_length=80),
                   title: str = Query("", max_length=150),
                   location: str = Query("", max_length=150),
                   limit: int = Query(50, ge=1, le=100)):
    allowed = configured_boards()
    if not allowed:
        raise HTTPException(503, "No employer job boards configured")
    if not valid_board(board) or board not in allowed:
        raise HTTPException(400, "Board is not configured")
    try:
        with httpx.Client(timeout=httpx.Timeout(10.0, connect=5.0), trust_env=False) as client:
            jobs = fetch_jobs(board, client)
    except SourceError as exc:
        raise HTTPException(502, "Employer job board unavailable") from exc
    results = [job for job in jobs if title.casefold() in job["title"].casefold()
               and location.casefold() in (job["location"] or "").casefold()]
    return {"source": "greenhouse", "synthetic": False, "total": len(results),
            "results": results[:limit], "note": "Published in the source feed; individual application links and eligibility are not independently verified."}
