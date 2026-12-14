import { useEffect, useRef, useState } from 'react';
import { getBoards, searchLiveJobs, safeApplicationUrl } from '../liveJobsApi.mjs';
import { rankJobs } from '../jobMatching.mjs';
import './LiveJobsPage.css';

function JobCard({ job, match }) {
  const link = safeApplicationUrl(job.application_url);
  return (
    <article className="card live-job-card">
      <div>
        <h2>{job.title}</h2>
        <p>{job.location || 'Location not supplied'} · Board: {job.board}</p>
        <p className="live-job-status">Published in employer feed · Eligibility not assessed</p>
        <p>Source updated: {job.source_updated_at || 'Not supplied'}</p>
        <p>Application link not independently verified.</p>
        <div className="live-job-match">
          {match.score === null ? <p>Skill coverage not scored — confirmed skills or recognized description mentions unavailable.</p> : <>
            <strong>{match.score}% description skill coverage</strong>
            <p>Matched: {match.matched.join(', ') || 'None'}</p>
            <p>Not in reviewed profile: {match.missing.join(', ') || 'None'}</p>
          </>}
          <p>Experience phrases: {Array.isArray(job.experience_mentions) && job.experience_mentions.length ? job.experience_mentions.join('; ') : 'No recognized phrase — check the original listing'}</p>
          <p>Overall eligibility: unassessed. Review original requirements, including graduation and location.</p>
        </div>
      </div>
      {link ? <a className="live-job-action" href={link} target="_blank" rel="noopener noreferrer">Open employer listing ↗</a> : <span>Application link unavailable</span>}
    </article>
  );
}

export default function LiveJobsPage({ reviewedSkills = [], onClearSkills, onReviewResume }) {
  const [boards, setBoards] = useState([]);
  const [board, setBoard] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [boardLoading, setBoardLoading] = useState(true);
  const [boardError, setBoardError] = useState('');
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [ranked, setRanked] = useState(true);
  const request = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setBoardLoading(true);
    setBoardError('');
    getBoards({ signal: controller.signal }).then(items => {
      if (controller.signal.aborted) return;
      setBoards(items);
      setBoard(current => items.includes(current) ? current : items[0] || '');
    }).catch(err => {
      if (!controller.signal.aborted) {
        setBoardError(err.message || 'Unable to load employer boards.');
        setBoards([]);
        setBoard('');
      }
    }).finally(() => { if (!controller.signal.aborted) setBoardLoading(false); });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => () => request.current?.abort(), []);

  async function onSearch(event) {
    event.preventDefault();
    if (!boards.includes(board)) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    setReport(null);
    try {
      const result = await searchLiveJobs({ board, title, location }, { signal: controller.signal });
      if (!controller.signal.aborted) setReport({ ...result, board });
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message || 'Unable to retrieve live listings.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return (
    <section className="page live-jobs-page">
      <header className="page-header">
        <h1 className="page-title">Live job discovery</h1>
        <p className="page-subtitle">Browse employer-published Greenhouse listings, separate from JobMarketIQ's synthetic analytics.</p>
      </header>
      <div className="live-job-message">
        <p>{reviewedSkills.length ? `${reviewedSkills.length} reviewed skills available for matching.` : 'Confirm skills in Resume Intelligence to enable personalized ranking.'}</p>
        <button className="live-job-action" type="button" onClick={onReviewResume}>Review resume skills</button>{' '}
        {reviewedSkills.length > 0 && <><button className="live-job-action" type="button" onClick={onClearSkills}>Clear skills</button>{' '}
          <label><input type="checkbox" checked={ranked} onChange={e => setRanked(e.target.checked)} /> Rank displayed listings by skill coverage</label></>}
        <p>Coverage compares dictionary mentions, not mandatory requirements or hiring probability. Only the returned listings are ranked.</p>
      </div>
      <form className="card live-job-form" onSubmit={onSearch}>
        <label>Employer board
          <select value={board} onChange={e => setBoard(e.target.value)} disabled={boardLoading || !boards.length || loading} required>
            {!boards.length && <option value="">No board available</option>}
            {boards.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>Job title contains
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Software Engineer" maxLength={150} disabled={loading} />
        </label>
        <label>Location contains
          <input value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. India or Pune" maxLength={150} disabled={loading} />
        </label>
        <button className="live-job-action" type="submit" disabled={!board || loading || boardLoading}>{loading ? 'Searching…' : 'Search listings'}</button>
      </form>
      {boardLoading && <p role="status">Loading configured employer boards…</p>}
      {boardError && <div role="alert" className="live-job-message">{boardError} <button className="live-job-action" onClick={() => setReload(n => n + 1)}>Retry boards</button></div>}
      {!boardLoading && !boardError && !boards.length && <p className="live-job-message">No employer boards configured. The server administrator must set JOBMARKETIQ_GREENHOUSE_BOARDS.</p>}
      {error && <p role="alert" className="live-job-message">{error}</p>}
      {loading && <p role="status">Requesting employer-published listings…</p>}
      {report && <section aria-label="Search results" className="live-job-results">
        <p role="status">Showing {report.results.length} of {report.total} matching listings from {report.board}.</p>
        <p className="live-job-message">{report.note || 'Published in the source feed; individual application links and eligibility are not independently verified.'}</p>
        {report.total === 0 && <p>No jobs matched these filters. Try a broader search.</p>}
        {rankJobs(report.results, reviewedSkills, ranked).map(({job, match}) => <JobCard key={job.id} job={job} match={match} />)}
      </section>}
    </section>
  );
}
