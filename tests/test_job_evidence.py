import httpx
from backend.services.job_evidence import description_evidence, MAX_DESCRIPTION
from backend.services.live_jobs import fetch_jobs


def test_html_skill_mentions_and_experience_evidence():
    result = description_evidence('&lt;p&gt;Python, React.js and JavaScript.&lt;/p&gt;&lt;p&gt;2–4 years of software development experience&lt;/p&gt;')
    assert result == {'description_status': 'available', 'description_skills': ['JavaScript', 'Python', 'React'], 'experience_mentions': ['2–4 years of software development experience']}


def test_hidden_script_and_style_ignored():
    assert description_evidence('<script>Java</script><style>React</style><p>Python</p>')['description_skills'] == ['Python']


def test_missing_empty_and_oversized_description():
    for value in (None, '', '<p> </p>', 42):
        assert description_evidence(value)['description_status'] == 'unavailable'
    assert description_evidence('x' * (MAX_DESCRIPTION + 1))['description_status'] == 'over_limit'


def test_no_inference_from_no_experience_evidence():
    result = description_evidence('Python preferred; experience is welcome.')
    assert result['experience_mentions'] == []
    assert result['description_skills'] == ['Python']


def test_job_feed_includes_evidence_not_raw_html():
    row = {'id': 1, 'title': 'Engineer', 'absolute_url': 'https://example.com/1', 'content': '<p>Java and 3+ years of experience</p>'}
    def handler(request):
        assert request.url.params['content'] == 'true'
        return httpx.Response(200, json={'jobs': [row]})
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        result = fetch_jobs('demo', client)[0]
    assert result['description_skills'] == ['Java']
    assert result['experience_mentions'] == ['3+ years of experience']
    assert 'content' not in result and result['application_link_verified'] is False
