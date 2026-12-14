# JobMarketIQ 2.0 — upgrade history

The early phase notes below record historical implementation and validation status. See the final section and README for current capabilities.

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

- At the audit date, a `.env` file was tracked publicly. Inspect it privately, rotate any exposed credentials, remove from tracking and consider history cleanup if needed. Do not commit real resumes or secrets.
- At the audit date, CORS allowed every origin. The upgrade later restricts default origins.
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


## Resume intelligence (Phase 04)

Install `requirements-resume.txt` in addition to existing dependencies, then start the existing backend and frontend. Open Career tools → Resume Intelligence. Upload a text-based PDF of at most 5 MiB and 10 pages; the frontend sends a raw `application/pdf` request to `POST /api/resume/analyze`. The parser uses pypdf and an explicit skills dictionary. The endpoint returns page count and skill mentions only, not raw text, filename or contact fields. Skills can be deselected in the browser for the current session; no profile is saved or connected to the matching engine yet. Skills are mentions, not proof of ability. Encrypted, corrupted, oversized and textless PDFs are rejected. OCR, experience extraction and eligibility evaluation are not implemented.

### Validation and limitations

- `pip install -r requirements-resume-test.txt` adds the test fixture generator.
- `python -m pytest tests/test_live_jobs.py tests/test_resume.py -q`: 20 isolated tests passed (10 new resume tests).
- `node --test frontend/tests/*.test.mjs`: 15 client tests passed (7 new resume tests).
- JSX transpilation syntax checks passed for App, Sidebar and ResumePage.
- Full frontend build/browser testing, full upstream regression, and network calls to employer boards remain unverified. These patches come from a partial snapshot, not a full clone.
- The parser limits request bytes, page count and extracted text, but these do not fully defend against malicious PDFs or decompression resource exhaustion. Before deployment, use an isolated worker with CPU/memory/time limits, authentication, rate limiting, strict CORS, HTTPS and review dependency vulnerabilities. Do not expose this endpoint to the public yet. Never log or commit real resume content.
- Next: explainable per-vacancy matching using reviewed skills and explicit requirements. Do not infer years of experience or graduation eligibility from keyword matches.


## Personalized job matching (Phase 05)

The Greenhouse adapter requests `content=true` and extracts recognized skill mentions and up to five explicit numeric experience phrases from bounded employer descriptions. Raw HTML is not returned; script/style text is ignored. Oversized or empty descriptions are unscored. The existing 5 MB upstream response limit still applies; boards with large feeds may fail and need pagination or a more selective adapter in future.

Confirm reviewed skills in Resume Intelligence and open Live Jobs. Browser-memory state is shared across those pages until cleared or refreshed. Ranking runs locally in the browser over the returned list (not the entire employer feed). Coverage is the rounded percentage of unique recognized description skill mentions present in the reviewed skills; extra candidate skills do not inflate it. Empty candidate skills, missing descriptions and zero recognized description skills yield no score, not zero. The user can disable ranking or clear confirmed skills. Experience phrases may come from any part of a listing, including preferred criteria, so the UI does not infer eligibility. Degree, graduation, location, work authorization and experience requirements need manual verification. This is deterministic keyword matching, not an LLM, ATS score or hiring probability.

### Validation

- `python -m pytest tests/test_live_jobs.py tests/test_resume.py tests/test_job_evidence.py -q`: 25 isolated tests passed, including five new evidence tests.
- `node --test frontend/tests/*.test.mjs`: 21 isolated tests passed, including six new matching tests.
- JSX syntax transpilation passed for App, ResumePage and LiveJobsPage.
- Live employer responses, full Vite compilation, browser interaction, complete upstream regression and production security remain unverified. Next milestone: LangGraph orchestration with structured evidence and explicit review gates.

## Phase 06–11 — integrated local-development prototype

- LangGraph: bounded multi-board read-only workflow, deduplication, matching, experience flags, and explicit review gate. It uses deterministic nodes; optional LLM drafting is a separate service. No autonomous external actions.
- Application assistance: skill-order suggestions based on confirmed skills, local letter/message templates, optional configured OpenAI Responses API drafts after UI consent, editable review and export. No external form filling or submission.
- Application tracker: browser-local data, manual statuses, due-date view, deduplication, JSON export, deletion; no cloud synchronization or push notifications.
- Scheduling: local CLI writes a private report atomically; configure OS scheduler yourself. See DAILY_REPORTS.md.
- Security: restrictive local CORS, blank .env.example, ignore private artifacts, removal of tracked .env from upgrade branch only, documented unresolved production controls. See SECURITY.md.
- Validation: add tests for graph, drafts, tracker, daily reports, API smoke and CORS; add GitHub Actions workflow for full regression and frontend build. Prior isolated test results remain historical. New tests and integrated build require confirmed execution.
- Deployment: local instructions are available in README. Public deployment, provider credentials and live end-to-end tests are not completed.

The default main branch is protected from these changes until review and merge.
