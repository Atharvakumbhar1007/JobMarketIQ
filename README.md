# JobMarketIQ 2.0

**AI-assisted career intelligence, job discovery and application management.**

JobMarketIQ combines the original data-science and salary-model demonstration with a practical, read-only career workflow. It is designed for early-career software engineers, while leaving hiring and application decisions under the candidate's control.

**Status:** Development prototype. The core upgrade is merged into main; the browser-preview deployment configuration is on `deploy/browser-preview`. Cloud deployment must be verified separately.

## Features

| Module | Capability |
| --- | --- |
| Market intelligence | Skill demand, location, salary and hiring charts based on synthetic demonstration data |
| Salary model | Random Forest trained on the synthetic dataset; not a verified real-world salary estimator |
| Live Jobs | Configured Greenhouse employer feeds, title/location filters, source links and provenance |
| Resume Intelligence | Bounded, text-based PDF skill extraction and user-reviewed skill selection |
| Career Workflow | Multi-board LangGraph discovery, deterministic skill coverage, experience evidence and human review |
| Application assistance | Resume skill-order suggestions, cover letter and recruiter-message templates; optional opt-in OpenAI text drafts |
| Tracker | Browser-local saved listings, manually updated status, follow-up dates, JSON export and deletion |
| Daily reports | Local command-line job report, schedulable with the operating system |

The system does **not** verify individual application URLs independently, determine final eligibility, auto-submit applications, fill external forms, send recruiter emails, or bypass access controls. Drafts and employer descriptions may contain errors. No employer board is enabled by default.

## Architecture

```mermaid
flowchart TD
    UI[React career workspace] --> API[FastAPI]
    API --> ML[Existing synthetic analytics and salary ML]
    API --> PDF[Local PDF skill extraction]
    API --> G[LangGraph career workflow]
    G --> D[Configured employer feeds]
    D --> M[Skill coverage and experience evidence]
    M --> R[Human review]
    API --> A[Application draft service]
    A --> T[Local template]
    A --> L[Optional OpenAI API]
    UI --> S[Browser-local application tracker]
    CLI[Local scheduled report command] --> G
```

Python, FastAPI, Pydantic, LangGraph, HTTPX, pypdf, React, Vite, Plotly, Pandas, NumPy, Scikit-learn, SQLAlchemy and SQLite. Optional LLM requests use the OpenAI Responses API. CI uses GitHub Actions.

## Getting started (local development)

Requirements: Git, Python 3.13 (legacy project target), Node.js 22.12+ or another supported Node release for the existing Vite version. Start from the upgrade branch:

```bash
git clone https://github.com/Atharvakumbhar1007/JobMarketIQ.git
cd JobMarketIQ
git switch feature/agentic-ai
python -m venv .venv
# macOS/Linux:
source .venv/bin/activate
# Windows PowerShell alternative: .venv\\Scripts\\Activate.ps1
python -m pip install -r requirements-dev.txt
```

The portable development dependency file replaces the need to install the original Windows-heavy environment snapshot; that snapshot is retained for reference. Dependencies are bounded, not fully locked. If installation fails, inspect the resolver output.

### 1. Configure private environment

Copy `.env.example` to `.env` locally; do not commit it. The existing SQLite path is used by default. Set `JOBMARKETIQ_GREENHOUSE_BOARDS` to a comma-separated list of employer board tokens whose use is permitted. No API key is needed for the public Greenhouse GET feed. Do not use invented board tokens in production.

For optional AI drafting, set `OPENAI_API_KEY` and `JOBMARKETIQ_DRAFT_MODEL` to a model available to your API account that supports structured Responses output. API charges may apply. Leave both blank for local templates. Never expose the key through a VITE_ variable.

### 2. Prepare the original analytics demo

```bash
python scripts/generate_dataset.py
python src/database/seed.py
python ml/train.py
```

The seeder generates the processed CSV and skill tables as well as populating SQLite. Use a disposable local database for this synthetic demo. Only load ML pickle artifacts produced by your trusted local training process.

### 3. Start backend

```bash
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --env-file .env
```

API: http://localhost:8000/docs. Health check: http://localhost:8000/health.

### 4. Start frontend in a second terminal

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. If Vite uses another port or host, configure the exact frontend origin in `JOBMARKETIQ_CORS_ORIGINS` and restart the backend. Optionally set the frontend's `VITE_API_BASE_URL`.

## Career workflow

1. Open Resume Intelligence. Upload a trusted, text-based PDF (max 5 MiB, 10 pages); OCR and encrypted PDFs are not supported. Review skill mentions and confirm them. Raw resume text is not returned or intentionally persisted.
2. Open Career Workflow, choose up to five configured employer boards and optionally enter title, location and relevant experience months. Run the graph. Failed boards are shown explicitly.
3. Review the ranked results. Skill coverage equals matched unique recognized mentions divided by total recognized description mentions; unavailable evidence is unscored. It is not an ATS score or hiring probability. Numeric experience phrases are review flags, not mandatory-criterion classifiers.
4. Prepare local drafts, or explicitly opt in to AI text drafting. Only title and reviewed skill mentions are sent to the external API, not the PDF. Review all claims, edit the draft, download it and apply manually on the original employer site.
5. Save jobs to Application Tracker; update status and follow-up dates yourself. Data is stored in this browser only; export and clear it as needed. Due dates are shown on opening the tracker, not pushed as notifications.

## API overview

| Method | Route | Description |
| --- | --- | --- |
| GET | /health | Health |
| GET | /api/jobs | Synthetic dataset listing |
| GET | /api/live-jobs/boards | Configured employer boards |
| GET | /api/live-jobs | Read-only filtered feed |
| POST | /api/resume/analyze | Raw PDF skill extraction |
| POST | /api/career/search | Multi-board graph search |
| POST | /api/career/draft | Draft-only application assistance |

Existing analytics, skills and salary endpoints are preserved.

## Daily report

Use `scripts/daily_jobs.py` with configured boards and an optional private JSON file of reviewed skills. See [Daily Reports](docs/DAILY_REPORTS.md) for the 9 AM IST scheduler setup. The application does not install a schedule or send notifications by itself. Keep generated reports private.

## Testing

```bash
python -m pytest -q
cd frontend
npm ci
node --test tests/*.test.mjs
npm run build
```

[Quality checks](.github/workflows/quality.yml) run backend tests and the frontend test/build on pushes to the upgrade branch and main, and on PRs targeting main. Check the Actions results before merging. Previously published phases passed 25 isolated backend and 21 frontend client tests in a partial local snapshot. Additional tests for graph execution, draft generation, tracker, reports and API smoke/CORS checks are included in this upgrade; their execution status must be verified separately. Live provider calls, full browser workflows and production controls are not certified.

## Project structure

```
backend/routers/         # FastAPI endpoints
backend/services/        # Live feeds, resume, evidence, graph, drafts
frontend/src/pages/      # Analytics, live jobs, resume, career, tracker
frontend/tests/          # Node client and tracker tests
src/analysis/            # Original synthetic analytics
src/database/            # Original SQLite models and seeder
ml/                      # Original salary ML
scripts/daily_jobs.py     # Local daily report command
tests/                   # Backend and regression tests
docs/                    # Setup, upgrade and security notes
.github/workflows/       # CI quality checks
```

## Security and deployment

Read [Security and privacy](docs/SECURITY.md) before exposing this application. The upgrade removes the original tracked .env from the current branch, but not from Git history; rotate any credentials that were exposed. This is not yet a production-ready authenticated service. Do not expose PDF parsing or paid LLM endpoints publicly. Remaining work includes independent application-link verification, additional employer sources, robust eligibility extraction, isolated PDF processing, authentication and rate limiting, secure deployment, and real browser/provider testing. Approved external form automation and delivery notifications are future integrations, not implemented features.

See the [upgrade history](docs/AGENTIC_UPGRADE.md) for technical decisions.

## Public browser preview deployment

See [Deployment guide](docs/DEPLOYMENT.md). The Render Docker configuration serves the frontend and synthetic analytics at one URL. Sensitive resume uploads, live employer requests, and AI drafting are disabled in this public preview. The full career tools remain available in local development. No public URL is claimed until the provider confirms deployment.
