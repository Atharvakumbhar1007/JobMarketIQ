"""Local, deterministic extraction. Skills are mentions, not verified proficiency."""
from io import BytesIO
import re

from pypdf import PdfReader

MAX_BYTES = 5 * 1024 * 1024
MAX_PAGES = 10
MAX_TEXT = 100_000

SKILLS = {
    "Java": r"(?:core\s+)?java", "JavaScript": r"javascript", "TypeScript": r"typescript",
    "Python": r"python", "C++": r"c\+\+", "C#": r"c#", "SQL": r"sql",
    "React": r"react(?:\.js)?", "Node.js": r"node(?:\.js|js)",
    "Express": r"express(?:\.js)?", "Spring Boot": r"spring\s+boot",
    "FastAPI": r"fastapi", "Django": r"django", "HTML": r"html5?", "CSS": r"css3?",
    "MySQL": r"mysql", "PostgreSQL": r"postgresql|postgres", "MongoDB": r"mongodb",
    "SQLite": r"sqlite", "Redis": r"redis", "Git": r"git", "GitHub": r"github",
    "Docker": r"docker", "Kubernetes": r"kubernetes", "Linux": r"linux",
    "REST APIs": r"rest(?:ful)?\s+apis?", "JWT": r"jwt", "Kafka": r"(?:apache\s+)?kafka",
    "LangChain": r"langchain", "LangGraph": r"langgraph", "RAG": r"rag|retrieval[- ]augmented generation",
    "LLMs": r"llms?|large language models?", "MCP": r"mcp|model context protocol",
    "Agentic AI": r"agentic\s+ai|ai\s+agents?", "Pandas": r"pandas", "NumPy": r"numpy",
    "Scikit-learn": r"scikit[- ]learn|sklearn", "AWS": r"aws", "Azure": r"azure",
    "CI/CD": r"ci\s*/\s*cd", "DSA": r"dsa|data structures\s*(?:&|and)\s*algorithms",
}


class ResumeError(ValueError):
    def __init__(self, message, status=422):
        super().__init__(message)
        self.status = status


def extract_skills(text):
    return sorted(name for name, pattern in SKILLS.items()
                  if re.search(r"(?<![\w.+#])(?:" + pattern + r")(?![\w+#])", text, re.I))


def analyze_pdf(data):
    if len(data) > MAX_BYTES:
        raise ResumeError("PDF exceeds 5 MiB limit", 413)
    if not data.startswith(b"%PDF-"):
        raise ResumeError("Expected a PDF file", 415)
    try:
        reader = PdfReader(BytesIO(data), strict=True)
        if reader.is_encrypted:
            raise ResumeError("Encrypted PDFs are not supported")
        pages = len(reader.pages)
        if not 1 <= pages <= MAX_PAGES:
            raise ResumeError("PDF must contain 1–10 pages")
        parts = []
        size = 0
        for page in reader.pages:
            part = page.extract_text() or ""
            size += len(part)
            if size > MAX_TEXT:
                raise ResumeError("Extracted text exceeds limit")
            parts.append(part)
    except ResumeError:
        raise
    except Exception as exc:
        raise ResumeError("PDF could not be parsed") from exc
    text = "\n".join(parts)
    if not text.strip():
        raise ResumeError("No selectable text found; scanned PDFs require OCR (not supported)")
    return {"page_count": pages, "skills": extract_skills(text),
            "method": "dictionary_keyword_mentions",
            "note": "Detected mentions only; review for accuracy. Experience and eligibility are not inferred."}
