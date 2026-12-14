"""Generate a private, read-only job report; schedule with your operating system."""
import argparse
import json
import os
from pathlib import Path
import sys
import tempfile
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from backend.routers.live_jobs import configured_boards
from backend.services.career_workflow import run_career_search
from backend.services.resume import SKILLS

def read_skills(path):
    if not path:
        return []
    file = Path(path)
    if file.stat().st_size > 16_384:
        raise ValueError("Skill file too large")
    data = json.loads(file.read_text(encoding="utf-8"))
    if not isinstance(data, list) or len(data) > 80 or any(not isinstance(s, str) or s not in SKILLS for s in data):
        raise ValueError("Skill file must contain a JSON array of reviewed dictionary skills")
    return list(dict.fromkeys(data))

def write_report(report, output):
    path = Path(output).expanduser()
    path.parent.mkdir(parents=True, exist_ok=True)
    # Atomic replacement; temp files are owner-only on Unix.
    temp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
            temp = Path(f.name)
            json.dump(report, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(temp, path)
    finally:
        if temp and temp.exists():
            temp.unlink()
    return path

def make_report(boards, skills, title, location, months, runner=run_career_search):
    result = runner(boards, skills, title, location, months, 15)
    return {"generated_at":datetime.now(timezone.utc).isoformat(),
            "search":{"boards":boards,"title":title,"location":location},
            "status":"partial" if result["failed_boards"] else "complete",
            **result}

def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--boards", required=True, help="Comma-separated configured board tokens, up to five")
    parser.add_argument("--skills-file", help="Private JSON list of reviewed skills; optional")
    parser.add_argument("--title", default="")
    parser.add_argument("--location", default="")
    parser.add_argument("--experience-months", type=int)
    parser.add_argument("--output", default=str(Path.home()/".jobmarketiq"/"daily-jobs.json"))
    args = parser.parse_args(argv)
    boards = list(dict.fromkeys(b.strip() for b in args.boards.split(",") if b.strip()))
    if not 1 <= len(boards) <= 5 or not set(boards).issubset(configured_boards()):
        parser.error("Select one to five configured employer boards")
    if len(args.title) > 150 or len(args.location) > 150 or (args.experience_months is not None and not 0 <= args.experience_months <= 600):
        parser.error("Invalid search filters")
    try:
        report = make_report(boards, read_skills(args.skills_file), args.title, args.location, args.experience_months)
        path = write_report(report, args.output)
    except (OSError, ValueError, ImportError) as exc:
        print("Report generation failed:", type(exc).__name__, file=sys.stderr)
        return 1
    print(f"Saved {len(report['results'])} listings to {path}. Failed boards: {len(report['failed_boards'])}. Review before applying.")
    return 2 if report["failed_boards"] else 0

if __name__ == "__main__":
    raise SystemExit(main())
