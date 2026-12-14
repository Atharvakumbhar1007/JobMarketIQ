"""Resume parsing endpoint: no persistence or external AI calls."""
from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool

from backend.services.resume import MAX_BYTES, ResumeError, analyze_pdf

router = APIRouter(prefix="/api/resume", tags=["resume"])


@router.post("/analyze")
async def analyze(request: Request):
    # Raw PDF body: bound bytes while reading, before parsing or spooling.
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/pdf":
        raise HTTPException(415, "Send application/pdf")
    chunks = bytearray()
    async for chunk in request.stream():
        if len(chunks) + len(chunk) > MAX_BYTES:
            raise HTTPException(413, "PDF exceeds 5 MiB limit")
        chunks.extend(chunk)
    try:
        return await run_in_threadpool(analyze_pdf, bytes(chunks))
    except ResumeError as exc:
        raise HTTPException(exc.status, str(exc)) from exc
