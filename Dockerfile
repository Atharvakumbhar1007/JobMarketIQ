FROM node:22-bookworm-slim AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# "/" is normalized to an empty API prefix by the existing clients.
ENV VITE_API_BASE_URL=/ VITE_PUBLIC_PREVIEW=1
RUN npm run build

FROM python:3.13-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY requirements-runtime.txt requirements-agentic.txt requirements-resume.txt ./
RUN pip install --no-cache-dir -r requirements-runtime.txt
COPY backend/ backend/
COPY src/ src/
COPY ml/ ml/
COPY scripts/ scripts/
RUN mkdir -p data/raw data/processed ml/models && python scripts/generate_dataset.py && python src/database/seed.py && python ml/train.py
COPY --from=frontend /build/dist frontend/dist
RUN useradd --create-home --uid 10001 appuser && chown -R appuser:appuser /app
USER appuser
EXPOSE 10000
CMD ["sh", "-c", "exec python -m uvicorn backend.public_demo:app --host 0.0.0.0 --port ${PORT:-10000} --limit-concurrency 10 --timeout-keep-alive 5"]
