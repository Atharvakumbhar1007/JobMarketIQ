import { useEffect, useRef, useState } from 'react';
import { getBoards, safeApplicationUrl } from '../liveJobsApi.mjs';
import { careerSearch, applicationDraft } from '../careerApi.mjs';
import './CareerPage.css';

function ApplicationCard({job, skills, onSave}) {
  const [draft,setDraft] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [consent,setConsent] = useState(false);
  const [reviewed,setReviewed] = useState(false);
  const [saved,setSaved] = useState('');
  function exportDraft() {
    if (!reviewed || !draft) return;
    const content = ['APPLICATION DRAFT — review before sending',job.title,'Resume skill order: '+draft.resume_skill_order.join(', '),'',draft.cover_letter,'',draft.outreach,'',...draft.checklist].join('\n');
    const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='application-draft.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  const link = safeApplicationUrl(job.application_url);
  async function prepare(useAi) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setError(''); setDraft(null); setReviewed(false);
    try {
      const response = await applicationDraft({title:job.title, skills, job_skills:job.description_skills || [], use_ai:useAi},{signal:controller.signal});
      if (!controller.signal.aborted) setDraft(response);
    } catch(e) { if (!controller.signal.aborted) setError(e.message); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }
  return <article className="card career-card">
    <h2>{job.title}</h2>
    <p>{job.location || 'Location not supplied'} · {job.board}</p>
    <p>Skill coverage: {job.match.score ?? 'Not scored'}{job.match.score !== null ? '%' : ''}</p>
    <p>Matched: {job.match.matched.join(', ') || 'None'}</p>
    <p>Not in profile: {job.match.missing.join(', ') || 'None'}</p>
    <p>Experience evidence: {(job.experience_mentions || []).join('; ') || 'Not available'}</p>
    {job.match.experience_review.length > 0 && <p className="career-warning">Review experience phrases above your entered experience: {job.match.experience_review.join('; ')}</p>}
    <p className="career-warning">Eligibility unassessed. Employer feed only; link not independently checked.</p>
    <div className="career-actions">
      <button type="button" disabled={busy} onClick={() => prepare(false)}>Prepare local drafts</button>
      <button type="button" disabled={busy || !consent} onClick={() => prepare(true)}>Prepare with AI</button>
      {link && <a href={link} target="_blank" rel="noopener noreferrer">Open listing</a>}
      {onSave && link && <button type="button" onClick={() => setSaved(onSave(job) ? 'Saved to Application Tracker.' : 'Could not save; check tracker storage.')}>Save to tracker</button>}
    </div>
    {saved && <p role="status">{saved}</p>}
    <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> Allow sending this title and reviewed skills to the configured OpenAI API for this draft. Charges may apply; no PDF is sent.</label>
    {busy && <p role="status">Preparing draft…</p>}
    {error && <p role="alert">{error}</p>}
    {draft && <div className="career-drafts">
      <h3>Resume skill order suggestion</h3><p>{draft.resume_skill_order.join(', ') || 'No reviewed skills'}</p>
      <p>{draft.method === 'ai_unverified' ? 'AI-generated text may contain errors or unsupported claims.' : 'Template draft — add only truthful supporting experience.'}</p>
      <label>Cover letter<textarea rows={7} value={draft.cover_letter} onChange={e => {setDraft({...draft,cover_letter:e.target.value});setReviewed(false);}} /></label>
      <label>Recruiter message<textarea rows={5} value={draft.outreach} onChange={e => {setDraft({...draft,outreach:e.target.value});setReviewed(false);}} /></label>
      <ul>{draft.checklist.map(item => <li key={item}>{item}</li>)}</ul>
      <label><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} /> I have reviewed these drafts and checked the vacancy requirements.</label>
      {reviewed && <><p role="status">Ready for your manual application. Nothing has been sent or submitted.</p><button type="button" onClick={exportDraft}>Download reviewed application draft</button></>}
    </div>}
  </article>;
}
export default function CareerPage({reviewedSkills=[],onSave}) {
  const [boards,setBoards] = useState([]);
  const [selected,setSelected] = useState([]);
  const [title,setTitle] = useState('');
  const [location,setLocation] = useState('');
  const [months,setMonths] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [report,setReport] = useState(null);
  const [searchSkills,setSearchSkills] = useState([]);
  const request = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    getBoards({signal:controller.signal}).then(items => {
      if (!controller.signal.aborted) {setBoards(items);setSelected(items.slice(0,1));}
    }).catch(e => {if (!controller.signal.aborted) setError(e.message);});
    return () => {controller.abort();request.current?.abort();};
  }, []);
  async function submit(e) {
    e.preventDefault();
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setBusy(true);setError('');setReport(null);setSearchSkills([...reviewedSkills]);
    try {
      const result = await careerSearch({boards:selected, skills:reviewedSkills, title, location, experience_months:months === '' ? null : Number(months),limit:15},{signal:controller.signal});
      if (!controller.signal.aborted) setReport(result);
    } catch(e) {if (!controller.signal.aborted) setError(e.message);}
    finally {if (!controller.signal.aborted) setBusy(false);}
  }
  return <section className="page career-page">
    <header className="page-header"><h1 className="page-title">Career workflow</h1><p className="page-subtitle">Multi-board LangGraph search, evidence-based ranking and draft-only application assistance.</p></header>
    <form className="card career-form" onSubmit={submit}>
      <fieldset disabled={busy}><legend>Select up to five configured boards</legend>
        {boards.length ? boards.map(board => <label key={board}><input type="checkbox" checked={selected.includes(board)}
          disabled={!selected.includes(board) && selected.length >= 5} onChange={e => setSelected(old => e.target.checked ? [...old,board] : old.filter(b => b !== board))} /> {board}</label>) : <p>No boards loaded; configure JOBMARKETIQ_GREENHOUSE_BOARDS.</p>}
      </fieldset>
      <label>Title contains<input maxLength={150} value={title} onChange={e => setTitle(e.target.value)} disabled={busy}/></label>
      <label>Location contains<input maxLength={150} value={location} onChange={e => setLocation(e.target.value)} disabled={busy}/></label>
      <label>Relevant experience in months (optional)<input type="number" min="0" max="600" step="1" value={months} onChange={e => setMonths(e.target.value)} disabled={busy}/></label>
      <p>{reviewedSkills.length} reviewed skills. Confirm skills in Resume Intelligence first for personalized coverage.</p>
      <button type="submit" disabled={busy || !selected.length}>{busy ? 'Searching…' : 'Run career workflow'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {report && <section className="career-results" aria-label="Career recommendations">
      <p role="status">{report.results.length} shown of {report.total} matching feed listings.</p>
      <p>Workflow: {report.trace.join(' → ')}</p>
      {report.failed_boards.length > 0 && <p role="alert">Unavailable boards: {report.failed_boards.join(', ')}. Results may be incomplete.</p>}
      <p>{report.note}</p>
      {report.results.map(job => <ApplicationCard key={job.id} job={job} skills={searchSkills} onSave={onSave}/>)}
    </section>}
  </section>;
}
