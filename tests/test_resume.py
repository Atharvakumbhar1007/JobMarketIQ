from io import BytesIO

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from reportlab.pdfgen import canvas

from backend.routers.resume import router
from backend.services.resume import MAX_BYTES, analyze_pdf, extract_skills

app = FastAPI()
app.include_router(router)
client = TestClient(app)


def pdf(*texts):
    out = BytesIO()
    c = canvas.Canvas(out)
    for text in texts:
        c.drawString(60, 750, text)
        c.showPage()
    c.save()
    return out.getvalue()


def post(data, mime="application/pdf"):
    return client.post("/api/resume/analyze", content=data, headers={"Content-Type": mime})


def test_skill_boundaries_and_aliases():
    assert extract_skills("JavaScript MySQL React.js C++ PostgreSQL") == ["C++", "JavaScript", "MySQL", "PostgreSQL", "React"]
    assert extract_skills("Core Java, SQL, LangGraph, RESTful APIs") == ["Java", "LangGraph", "REST APIs", "SQL"]


def test_valid_pdf_and_privacy():
    response = post(pdf("Synthetic Person: Python, FastAPI; fake@example.org", "Python and Git"))
    assert response.status_code == 200
    assert response.json()["page_count"] == 2
    assert response.json()["skills"] == ["FastAPI", "Git", "Python"]
    assert "fake@example.org" not in response.text
    assert "Synthetic Person" not in response.text


def test_wrong_content_type():
    assert post(pdf("Java"), "text/plain").status_code == 415


def test_not_pdf():
    assert post(b"not PDF").status_code == 415


def test_corrupt_pdf():
    assert post(b"%PDF-1.7\ninvalid").status_code == 422


def test_too_large():
    assert post(b"x" * (MAX_BYTES + 1)).status_code == 413


def test_too_many_pages():
    assert post(pdf(*(["Python"] * 11))).status_code == 422


def test_no_text():
    assert post(pdf(" ")).status_code == 422


def test_encrypted():
    writer = PdfWriter()
    writer.add_blank_page(width=100, height=100)
    writer.encrypt("password")
    out = BytesIO()
    writer.write(out)
    assert post(out.getvalue()).status_code == 422


def test_unknown_skills_not_fabricated():
    assert analyze_pdf(pdf("Synthetic applicant"))["skills"] == []
