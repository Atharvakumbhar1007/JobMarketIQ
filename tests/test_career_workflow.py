import pytest
from backend.services.career_workflow import score_job, run_career_search
from backend.services.live_jobs import SourceError

def job(id="a", title="Junior Engineer"):
    return {"id":id, "title":title, "location":"Pune", "description_status":"available",
            "description_skills":["Python","Java"], "experience_mentions":["2 years of experience"]}

def test_score_and_experience_evidence():
    result = score_job(job(), ["Python"], 3)["match"]
    assert result["score"] == 50 and result["matched"] == ["Python"]
    assert result["missing"] == ["Java"] and result["eligibility"] == "unassessed"
    assert result["experience_review"] == ["2 years of experience"]

def test_unscored_without_profile():
    assert score_job(job(), [])["match"]["score"] is None

def test_graph_filters_deduplicates_and_preserves_failures():
    def loader(board):
        if board == "bad":
            raise SourceError("unavailable")
        return [job(), job(), job("b","Designer")]
    report = run_career_search(["ok","bad"], ["Python"], "Engineer", "Pune", loader=loader)
    assert report["total"] == 1 and report["failed_boards"] == ["bad"]
    assert report["trace"] == ["discovery","matching","eligibility_review","human_review_required"]
    assert report["requires_review"] is True

def test_graph_empty_result():
    report = run_career_search(["ok"], [], loader=lambda _: [])
    assert report["results"] == [] and report["total"] == 0
