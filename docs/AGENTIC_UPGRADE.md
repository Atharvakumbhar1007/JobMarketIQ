# JobMarketIQ 2.0 — audit and development plan

Base inspected: main tree 7603fedbcb4ca78428a12d72c7141570d17cd8ea.

Keep existing analytics, salary prediction and skill-gap endpoints intact. Their source dataset is synthetic; label their results as demonstrations, not current market evidence. The existing `/api/jobs` reads a processed CSV. The new `/api/live-jobs` reads employer-published feeds and never mixes them into synthetic analytics.

## Milestones

1. Audit and regression baseline (source inspection complete; full regression pending).
2. Read-only live vacancy discovery (first Greenhouse adapter implemented; frontend, caching, independent link checks and live network validation pending).
3. Private PDF resume parsing and eligibility matching.
4. LangGraph workflows and evidence-based recommendations.
5. Draft application documents and outreach for review; supported form filling only where permitted.
6. Application tracker and scheduling.
7. Security, CI and deployment.

## Risks and prerequisites

- A `.env` file is tracked publicly. Inspect it privately, rotate any exposed credentials, remove from tracking and consider history cleanup if needed. Do not commit real resumes or secrets.
- Current CORS settings allow every origin. Restrict before production.
- Source API availability, employer terms, rate limits, and data retention need review before enabling boards. Do not crawl arbitrary URLs or submit applications without approval.
- The existing requirements file includes Windows-specific dependencies; full cross-platform regression has not been run.
- Greenhouse source presence is not independent link verification or eligibility confirmation. `updated_at` is not necessarily the original posting date.

## First adapter setup

The official Greenhouse job board documentation is at https://docs.greenhouse.io/job-board.html. Configure only employer boards authorized for the intended use. No credentials are required for public GET requests. The endpoint does not take arbitrary host URLs.

Add `live_jobs` to the existing `backend/main.py` router imports, and `app.include_router(live_jobs.router)` after the other routers (the supplied patch does this). Existing requirements already include `httpx` and `pytest`.

Bash example (`exampleboard` is a placeholder, not a verified live employer):

```sh
export JOBMARKETIQ_GREENHOUSE_BOARDS=exampleboard
python -m uvicorn backend.main:app --reload --port 8000
```

PowerShell: `$env:JOBMARKETIQ_GREENHOUSE_BOARDS = "exampleboard"`.

Use `/api/live-jobs/boards` and `/api/live-jobs?board=exampleboard&title=python&location=Pune`. The adapter does not yet have a dashboard, scheduler, experience classifier or persistent storage. Mocked tests validate the adapter and router in isolation: `python -m pytest tests/test_live_jobs.py -q`. A full application and network test is still required.
