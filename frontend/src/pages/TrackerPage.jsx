import {STATUSES,dueFollowUps,localToday} from '../applicationTracker.mjs';
import {safeApplicationUrl} from '../liveJobsApi.mjs';
import './CareerPage.css';

export default function TrackerPage({rows,onUpdate,onRemove,onClear,error}) {
  const due = dueFollowUps(rows,localToday());
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));
    const link = document.createElement('a'); link.href=url; link.download='jobmarketiq-applications.json'; link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <section className="page career-page">
    <header className="page-header"><h1 className="page-title">Application tracker</h1><p className="page-subtitle">Manually record application outcomes and follow-up dates.</p></header>
    <div className="card career-form">
      <p>Saved: {rows.length} · Applied: {rows.filter(j=>j.status==='applied').length} · Interviews: {rows.filter(j=>j.status==='interview').length} · Follow-ups due: {due.length}</p>
      <p>Data stays in this browser's local storage. Not synced, encrypted, or suitable for shared devices. Export a backup before clearing it.</p>
      {error && <p role="alert">{error}</p>}
      <div className="career-actions"><button type="button" disabled={!rows.length} onClick={download}>Export JSON</button><button type="button" disabled={!rows.length} onClick={()=>{if(window.confirm('Delete all saved applications from this browser?'))onClear();}}>Clear all</button></div>
    </div>
    <div className="career-results">
      {!rows.length && <p>Save an employer listing from Career Workflow to begin.</p>}
      {rows.map(row=><article key={row.id} className="card career-card">
        <h2>{row.title}</h2><p>{row.board} · {row.location || 'Location not supplied'}</p>
        {due.some(j=>j.id===row.id) && <p className="career-warning">Follow-up due</p>}
        <label>Status<select value={row.status} onChange={e=>onUpdate(row.id,{status:e.target.value})}>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
        <label>Follow-up date<input type="date" value={row.follow_up} onChange={e=>onUpdate(row.id,{follow_up:e.target.value})}/></label>
        <div className="career-actions"><a href={safeApplicationUrl(row.application_url)} target="_blank" rel="noopener noreferrer">Open listing</a><button type="button" onClick={()=>onRemove(row.id)}>Remove</button></div>
      </article>)}
    </div>
  </section>;
}
