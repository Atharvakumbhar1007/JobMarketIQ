"""Career workflow and draft tools for local development."""
from typing import Annotated
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, StringConstraints
from backend.routers.live_jobs import configured_boards
from backend.services.career_workflow import run_career_search
from backend.services.resume import SKILLS

router = APIRouter(prefix="/api/career", tags=["career"])
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=150)]
Board = Annotated[str, StringConstraints(pattern=r"^[a-zA-Z0-9_-]{1,80}$")]
Skill = Annotated[str, StringConstraints(max_length=80)]

class SearchRequest(BaseModel):
    boards: list[Board] = Field(min_length=1, max_length=5)
    skills: list[Skill] = Field(default_factory=list, max_length=80)
    title: ShortText = ""
    location: ShortText = ""
    experience_months: int | None = Field(default=None, ge=0, le=600)
    limit: int = Field(default=15, ge=1, le=50)

def validate_skills(skills):
    if any(skill not in SKILLS for skill in skills):
        raise HTTPException(422, "Only reviewed dictionary skills are accepted")
    return list(dict.fromkeys(skills))

@router.post("/search")
def search(request: SearchRequest):
    boards = list(dict.fromkeys(request.boards))
    if not set(boards).issubset(configured_boards()):
        raise HTTPException(400, "Select configured employer boards")
    skills = validate_skills(request.skills)
    try:
        return run_career_search(boards, skills, request.title, request.location, request.experience_months, request.limit)
    except ImportError as exc:
        raise HTTPException(503, "Install requirements-agentic.txt") from exc

from backend.services.application_drafts import template_draft, ai_draft, DraftError

class DraftRequest(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
    skills: list[Skill] = Field(default_factory=list, max_length=80)
    job_skills: list[Skill] = Field(default_factory=list, max_length=80)
    use_ai: bool = False

@router.post("/draft")
def draft(request: DraftRequest):
    skills = validate_skills(request.skills)
    job_skills = validate_skills(request.job_skills)
    if request.use_ai:
        try:
            return ai_draft(request.title, skills, job_skills)
        except DraftError as exc:
            raise HTTPException(502, str(exc)) from exc
    return template_draft(request.title, skills, job_skills)
