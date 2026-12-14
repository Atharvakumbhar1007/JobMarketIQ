# JobMarketIQ 🧠📊

**AI-powered Job Market & Career Intelligence Platform**

JobMarketIQ is an end-to-end data science platform that analyzes job-market data to identify skill demand, salary trends, location opportunities, and personalized skill gaps. 

![Upgrade In Development](https://img.shields.io/badge/Upgrade-In%20development-blue)
![Python 3.13](https://img.shields.io/badge/Python-3.13-blue)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)
![React](https://img.shields.io/badge/Frontend-React+Vite-61DAFB)
![Scikit-Learn](https://img.shields.io/badge/ML-Scikit--Learn-F7931E)

## 🎯 Features

1. **Skill Demand Analysis**: NLP-powered extraction of technical skills from job postings to highlight the most in-demand technologies in the synthetic demonstration dataset.
2. **Salary Intelligence**: Machine Learning prediction model (RandomForest) to estimate salaries based on role, location, experience, and work mode. The original README reported **R² = 0.98** and **MAE = 1.15 LPA** on the synthetic-data project; these do not establish real-world predictive performance.
3. **Personalized Skill Gap Analyzer**: Compares a user's current tech stack against market requirements for a target role, highlighting missing high-value skills.
4. **Interactive Dashboard**: Modern, glassmorphism-styled React dashboard with Plotly charts visualizing geographic hotspots, remote work trends, and company hiring volumes.

## JobMarketIQ 2.0 — career tools (development)

- Live Jobs: configured Greenhouse employer feeds, title/location filters and source application URLs. Listings are separate from the synthetic analytics dataset; eligibility and link availability are not independently verified.
- Resume Intelligence: upload a text-based PDF locally, extract dictionary-based skill mentions, review and confirm skills for the current session. Confirmed skills are shared with Live Jobs in browser memory; no resume content or profile is intentionally persisted by this feature; no LLM call is made.
- Personalized matching: request employer descriptions, extract known skill mentions and explicit experience phrases, rank returned listings by reviewed skill coverage, and display matched/missing mentions. Eligibility remains unassessed; coverage is not an ATS score or hiring probability.
- Planned: evidence-based eligibility checks, LangGraph orchestration, application drafts and tracking, scheduling.

The new endpoints and frontend clients have isolated tests; the complete application, live employer feeds and browser rendering remain unverified. This is not a production-ready upload service. The legacy analytics and salary models use synthetic data; never treat those rows as current vacancies.

## 🏗️ Architecture & Technology Stack

- **Data Processing**: Pandas, Python
- **NLP**: Regex-based token matching against a predefined skill dictionary
- **Database**: SQLite (SQLAlchemy ORM)
- **Machine Learning**: Scikit-learn (RandomForestRegressor)
- **Backend API**: FastAPI
- **Frontend**: React (Vite), Plotly.js, standard CSS (Dark theme + Glassmorphism)

## 📂 Project Structure

```
JobMarketIQ/
├── backend/            # FastAPI Application
│   ├── routers/        # API endpoints (analytics, jobs, salary, skills)
│   ├── main.py         # App entry point
│   └── schemas.py      # Pydantic models
├── data/               # Datasets
│   ├── processed/      # Cleaned CSVs used for database seeding
│   └── raw/            # Raw synthetic data
├── docs/               # Documentation
├── frontend/           # React + Vite Application
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/      # Dashboard pages
│   │   ├── api.js      # API client wrappers
│   │   └── index.css   # Global design system
├── ml/                 # Machine Learning
│   ├── models/         # Trained model artifacts (.pkl)
│   ├── predict.py      # Inference logic
│   └── train.py        # Model training logic
├── scripts/            # Utilities
│   └── generate_dataset.py # Synthetic data generator
├── src/                # Core Data Pipeline
│   ├── analysis/       # Pandas-based analysis modules
│   ├── data/           # ETL and NLP skill extraction logic
│   └── database/       # SQLAlchemy models and SQLite connection
└── tests/              # Pytest unit tests
```

## 🚀 Getting Started

### 1. Backend Setup

```bash
# Create a virtual environment
python -m venv .venv
.venv\Scripts\activate

# Install requirements
pip install -r requirements.txt
pip install -r requirements-resume.txt

# Run the synthetic data generator
python scripts/generate_dataset.py

# Run the database seeder (also runs skill extraction)
python src/database/seed.py

# Train the ML model
python ml/train.py

# Start the FastAPI server
python -m uvicorn backend.main:app --reload --port 8000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` to view the interactive dashboard. Visit `http://localhost:8000/docs` to view the FastAPI interactive API documentation.

### 3. Career tools setup and tests

See [the upgrade guide](docs/AGENTIC_UPGRADE.md) for employer board configuration. Open Career tools → Live Jobs or Resume Intelligence. For resume parsing, use a text-based PDF (max 5 MiB / 10 pages); scanned and encrypted PDFs are unsupported. Review skill mentions before using them. Confirm the selected skills, then open Live Jobs and search a configured employer board. The page ranks the returned listings by `matched unique description skill mentions / total unique recognized description skill mentions × 100`, unless ranking is disabled. Missing evidence is not scored. Experience phrases are shown for manual review, not used to infer eligibility. Clear confirmed skills at any time or refresh the app.

```bash
pip install -r requirements-resume-test.txt
python -m pytest tests/test_live_jobs.py tests/test_resume.py tests/test_job_evidence.py -q
node --test frontend/tests/*.test.mjs
```

Run the complete regression suite and frontend build in the full clone before deployment. The added upload endpoint is for local development only; before exposing it publicly, add authentication, rate limits, isolated PDF processing with resource/time limits, dependency security review, strict CORS and HTTPS. Never commit real resumes or secrets. Review the existing tracked `.env` privately and rotate any exposed credentials.
