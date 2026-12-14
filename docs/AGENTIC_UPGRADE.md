# JobMarketIQ 2.0 — audit and development plan

Base inspected: main tree 7603fedbcb4ca78428a12d72c7141570d17cd8ea.

Keep existing analytics, salary prediction and skill-gap endpoints intact. Their source dataset is synthetic; label their results as demonstrations, not current market evidence. The existing `/api/jobs` reads a processed CSV. The new `/api/live-jobs` reads employer-published feeds and never mixes them into synthetic analytics.

## Milestones

1. Audit and regression baseline (source inspection complete; full regression pending).
2. Read-only live vacancy discovery (first Greenhouse adapter and React search page implemented; caching, independent link checks, full frontend build and live network validation pending).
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

Use `/api/live-jobs/boards` and `/api/live-jobs?board=exampleboard&title=python&location=Pune`. The dashboard now has a dedicated Live Jobs page. Scheduling, experience classification and persistent storage remain pending. Mocked tests validate the adapter and router in isolation: `python -m pytest tests/test_live_jobs.py -q`. A full application and network test is still required.

## Live Jobs dashboard (Phase 02 follow-up)

Start the existing backend as above and the existing React frontend with `cd frontend`, `npm ci`, `npm run dev` (use the Node version required by the existing Vite dependency). Optionally set `VITE_API_BASE_URL` in your local frontend environment; the default is `http://localhost:8000`. Open Career tools → Live Jobs. Select a configured board, enter optional title and location substrings, then search. Up to 100 matching feed listings are returned; the total may be larger. The page distinguishes source publication from independent link verification and eligibility. No boards are configured by default. `Remote` as a location filter is text matching, not confirmation of eligibility in India.

### Validation

- `python -m pytest tests/test_live_jobs.py -q`: 10 isolated backend tests passed.
- `node --test frontend/tests/liveJobsApi.test.mjs`: 8 mocked frontend client tests passed.
- JSX transpilation syntax checks passed for App, Sidebar and LiveJobsPage using the available TypeScript compiler.
- Full Vite build, browser rendering, real employer feed calls, and regression tests against the complete repository remain unverified. The local patch workspace is a partial upstream snapshot, not a full clone.

### Next milestone

Private PDF parsing and candidate skill extraction. Do not upload personal resumes into the repository; use synthetic fixtures for tests. Build explainable per-vacancy matching after sufficient real job requirements have been collected.
