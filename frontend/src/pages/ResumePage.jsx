import { useEffect, useRef, useState } from 'react';
import { analyzeResume } from '../resumeApi.mjs';
import './ResumePage.css';

export default function ResumePage({ reviewedSkills = [], onConfirmSkills }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState([]);
  const [confirmed, setConfirmed] = useState(false);
  const request = useRef(null);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);

  async function submit(e) {
    e.preventDefault();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setError(''); setResult(null); setSelected([]); setConfirmed(false);
    try {
      const data = await analyzeResume(file, { signal: controller.signal });
      if (request.current !== controller) return;
      setResult(data); setSelected(data.skills);
    } catch (err) {
      if (request.current === controller && !controller.signal.aborted) setError(err.message);
    } finally {
      if (request.current === controller) { setBusy(false); request.current = null; }
    }
  }
  function choose(e) {
    setFile(e.target.files?.[0] || null); setResult(null); setSelected([]); setError(''); setConfirmed(false);
  }
  return (
    <section className="page resume-page">
      <header className="page-header">
        <h1 className="page-title">Resume intelligence</h1>
        <p className="page-subtitle">Extract skill mentions from a text-based PDF and review them yourself.</p>
      </header>
      {reviewedSkills.length > 0 && <p className="resume-muted">{reviewedSkills.length} previously confirmed skills are in use for matching until replaced or cleared. <button type="button" onClick={() => { onConfirmSkills([]); setConfirmed(false); }}>Clear confirmed skills</button></p>}
      <form className="card resume-form" onSubmit={submit}>
        <label htmlFor="resume-pdf">Resume PDF (up to 5 MiB, 10 pages)</label>
        <input id="resume-pdf" type="file" accept="application/pdf,.pdf" onChange={choose} disabled={busy} required />
        <p className="resume-muted">Local development only. The analysis endpoint does not persist files or send them to an LLM. Scanned or password-protected PDFs are not supported.</p>
        <button type="submit" disabled={!file || busy}>{busy ? 'Analyzing…' : 'Extract skills'}</button>
      </form>
      {busy && <p role="status">Analyzing PDF…</p>}
      {error && <p className="resume-error" role="alert">{error}</p>}
      {result && <section className="card resume-results" aria-label="Resume analysis">
        <h2>{result.skills.length} skill mentions · {result.page_count} page(s)</h2>
        <p className="resume-muted">Review detected mentions. They do not establish proficiency, experience or eligibility.</p>
        {result.skills.length === 0 ? <p>No known dictionary skills detected.</p> : <>
          <div className="resume-skills">{result.skills.map(skill => <label key={skill}>
            <input type="checkbox" checked={selected.includes(skill)} onChange={e => {
              setSelected(prev => e.target.checked ? [...prev, skill] : prev.filter(s => s !== skill)); setConfirmed(false);
            }} />{skill}
          </label>)}</div>
          <button type="button" onClick={() => { onConfirmSkills([...selected]); setConfirmed(true); }}>Confirm selected skills</button>
          {confirmed && <p role="status">Confirmed {selected.length} skill(s). Open Live Jobs to rank listings. Skills remain in memory until cleared or the page is refreshed.</p>}
        </>}
      </section>}
    </section>
  );
}
