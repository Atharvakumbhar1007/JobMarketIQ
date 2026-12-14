"""Bounded, read-only LangGraph job search with explainable evidence."""
from typing import TypedDict
import re
import httpx

from backend.services.live_jobs import fetch_jobs, SourceError

class CareerState(TypedDict, total=False):
    boards: list[str]
    skills: list[str]
    title: str
    location: str
    experience_months: int | None
    limit: int
    jobs: list[dict]
    failures: list[str]
    recommendations: list[dict]
    trace: list[str]

def score_job(job, skills, experience_months=None):
    known = {s.strip().casefold() for s in skills if s.strip()}
    mentions = {s.casefold(): s for s in job.get("description_skills", [])}
    matched = [v for k, v in mentions.items() if k in known]
    missing = [v for k, v in mentions.items() if k not in known]
    score = round(100 * len(matched) / len(mentions)) if known and mentions and job.get("description_status") == "available" else None
    flags = []
    for phrase in job.get("experience_mentions", []):
        # Only compare the first numeric value; this is not a mandatory requirement classifier.
        m = re.search(r"[0-9]+", phrase)
        if m and experience_months is not None and experience_months < int(m.group()) * 12:
            flags.append(phrase)
    return {**job, "match": {"score": score, "matched": matched, "missing": missing,
                           "experience_review": flags, "eligibility": "unassessed"}}

def discover(state, loader):
    jobs = {}
    failures = []
    for board in state["boards"]:
        try:
            rows = loader(board)
        except SourceError:
            failures.append(board)
            continue
        for job in rows:
            if state.get("title", "").casefold() not in job["title"].casefold():
                continue
            if state.get("location", "").casefold() not in (job.get("location") or "").casefold():
                continue
            jobs.setdefault(job["id"], job)
    return {"jobs": list(jobs.values()), "failures": failures, "trace": ["discovery"]}

def employer_loader(board):
    with httpx.Client(timeout=httpx.Timeout(10, connect=5), trust_env=False) as client:
        return fetch_jobs(board, client)

def evaluate(state):
    results = [score_job(j, state.get("skills", []), state.get("experience_months")) for j in state["jobs"]]
    results.sort(key=lambda j: j["match"]["score"] if j["match"]["score"] is not None else -1, reverse=True)
    return {"recommendations": results[:state["limit"]], "trace": state["trace"] + ["matching"]}

def review(state):
    return {"trace": state["trace"] + ["eligibility_review", "human_review_required"]}

def run_career_search(boards, skills, title="", location="", experience_months=None, limit=15, loader=employer_loader):
    from langgraph.graph import StateGraph, START, END

    graph = StateGraph(CareerState)
    graph.add_node("discover", lambda s: discover(s, loader))
    graph.add_node("match", evaluate)
    graph.add_node("review", review)
    graph.add_edge(START, "discover")
    graph.add_edge("discover", "match")
    graph.add_edge("match", "review")
    graph.add_edge("review", END)
    state = graph.compile().invoke({"boards": boards, "skills": skills, "title": title,
                                    "location": location, "experience_months": experience_months, "limit": limit})
    return {"results": state["recommendations"], "total": len(state["jobs"]), "failed_boards": state["failures"],
            "trace": state["trace"], "requires_review": True,
            "note": "Employer feed publication only. Review original eligibility and application availability."}
