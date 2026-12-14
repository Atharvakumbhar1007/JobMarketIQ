"""Read-only adapter for employer-published Greenhouse job boards."""
import re
from datetime import datetime, timezone
from urllib.parse import urlsplit

import httpx

from backend.services.job_evidence import description_evidence

TOKEN = re.compile(r"[a-zA-Z0-9_-]{1,80}\Z")
MAX_BYTES = 5_000_000


class SourceError(Exception):
    """The upstream job board could not be read safely."""


def valid_board(board: str) -> bool:
    return bool(TOKEN.fullmatch(board))


def https_url(value):
    if not isinstance(value, str) or any(ord(c) < 33 for c in value):
        return None
    try:
        p = urlsplit(value)
        if p.scheme == "https" and p.hostname and not p.username and not p.password:
            return value
    except ValueError:
        pass
    return None


def normalize_jobs(payload, board, fetched_at):
    if not isinstance(payload, dict) or not isinstance(payload.get("jobs"), list):
        raise SourceError("Unexpected job board response")
    jobs = {}
    for row in payload["jobs"]:
        if not isinstance(row, dict):
            continue
        job_id, title = row.get("id"), row.get("title")
        url = https_url(row.get("absolute_url"))
        if type(job_id) is not int or not isinstance(title, str) or not title.strip() or not url:
            continue
        location = row.get("location")
        location = location.get("name") if isinstance(location, dict) else None
        updated = row.get("updated_at")
        jobs[job_id] = {
            "id": f"greenhouse:{board}:{job_id}", "title": title.strip(),
            "board": board, "location": location if isinstance(location, str) else None,
            "application_url": url, "source": "greenhouse", "synthetic": False,
            "source_updated_at": updated if isinstance(updated, str) else None,
            "fetched_at": fetched_at, "source_status": "published_in_feed",
            "application_link_verified": False,
            **description_evidence(row.get("content")),
        }
    return list(jobs.values())


def fetch_jobs(board: str, client: httpx.Client):
    if not valid_board(board):
        raise ValueError("Invalid board token")
    url = f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs?content=true"
    try:
        with client.stream("GET", url, follow_redirects=False) as response:
            response.raise_for_status()
            chunks = bytearray()
            for chunk in response.iter_bytes():
                chunks.extend(chunk)
                if len(chunks) > MAX_BYTES:
                    raise SourceError("Job board response exceeds size limit")
        import json
        payload = json.loads(chunks)
    except (httpx.HTTPError, ValueError) as exc:
        raise SourceError("Unable to read employer job board") from exc
    return normalize_jobs(payload, board, datetime.now(timezone.utc).isoformat())
