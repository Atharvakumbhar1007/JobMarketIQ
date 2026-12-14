import json
import pytest
from scripts.daily_jobs import read_skills,write_report,make_report

def test_skill_file_validation(tmp_path):
    p=tmp_path/"skills.json"
    p.write_text('["Java","Java","Python"]')
    assert read_skills(p)==["Java","Python"]
    p.write_text('["unknown"]')
    with pytest.raises(ValueError):
        read_skills(p)

def test_private_report_replace(tmp_path):
    p=tmp_path/"report.json"
    write_report({"total":1},p)
    write_report({"total":0},p)
    assert json.loads(p.read_text())=={"total":0}

def test_partial_feed_status():
    report=make_report(["demo"],[],"","",None,runner=lambda *args:{"results":[],"failed_boards":["demo"],"total":0})
    assert report["status"]=="partial" and report["total"]==0
