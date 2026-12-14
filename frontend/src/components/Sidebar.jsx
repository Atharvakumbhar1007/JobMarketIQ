const NAV_ITEMS = [
  { id: 'overview', icon: '📊', label: 'Dashboard' },
  { id: 'skills', icon: '🧠', label: 'Skill Demand' },
  { id: 'salary', icon: '💰', label: 'Salary Intel' },
  { id: 'locations', icon: '📍', label: 'Locations' },
  { id: 'gap', icon: '🎯', label: 'Skill Gap' },
  { id: 'predictor', icon: '🤖', label: 'Salary Predictor' },
];

export default function Sidebar({ active, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-title">JobMarketIQ</div>
        <div className="sidebar-logo-sub">AI Intelligence Platform</div>
      </div>
      <nav className="sidebar-nav">
        <div className="nav-section-label">Analytics</div>
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            className={`nav-item ${active === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
            style={{ width: '100%', textAlign: 'left' }}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
        <div className="nav-section-label">Career tools</div>
        <button
          className={`nav-item ${active === 'liveJobs' ? 'active' : ''}`}
          aria-current={active === 'liveJobs' ? 'page' : undefined}
          onClick={() => onNavigate('liveJobs')}
          style={{ width: '100%', textAlign: 'left' }}
        >
          <span className="nav-icon">💼</span>
          <span>Live Jobs</span>
        </button>
        <button className={`nav-item ${active === 'resume' ? 'active' : ''}`}
          aria-current={active === 'resume' ? 'page' : undefined}
          onClick={() => onNavigate('resume')} style={{ width: '100%', textAlign: 'left' }}>
          <span className="nav-icon">📄</span><span>Resume Intelligence</span>
        </button>
        <button className={`nav-item ${active === 'career' ? 'active' : ''}`} aria-current={active === 'career' ? 'page' : undefined}
          onClick={() => onNavigate('career')} style={{ width: '100%', textAlign: 'left' }}>
          <span className="nav-icon">🧭</span><span>Career Workflow</span>
        </button>
        <button className={`nav-item ${active === 'tracker' ? 'active' : ''}`} aria-current={active === 'tracker' ? 'page' : undefined}
          onClick={() => onNavigate('tracker')} style={{ width: '100%', textAlign: 'left' }}>
          <span className="nav-icon">📋</span><span>Application Tracker</span>
        </button>
      </nav>
      <div style={{ padding: '16px 24px', borderTop: '1px solid var(--color-border)' }}>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.8 }}>
          <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>Data Source</div>
          <div>Analytics: 5,000 synthetic listings</div>
          <div>Live Jobs: employer feeds</div>
          <div>Indian tech market · 2026</div>
        </div>
      </div>
    </aside>
  );
}
