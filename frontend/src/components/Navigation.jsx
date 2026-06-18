import React from 'react';

export default function Navigation({ user, currentScreen, onNavigate, onLogout }) {
  const showAddEntry = user.role === 'Staff' || user.role === 'Admin';
  const showReports = user.role === 'Admin' || user.role === 'Management';

  return (
    <nav className="sidebar-nav">
      {/* Logo */}
      <div className="logo-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="logo-icon">🛡️</span>
          <span className="logo-text" style={{ fontSize: '18px' }}>SDRCL</span>
        </div>
        <div style={{ fontSize: '9px', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', lineHeight: '1.3', letterSpacing: '0.2px' }}>
          Student Disciplinary Record & Counselling Log
        </div>
      </div>

      {/* Menu Links */}
      <ul className="nav-links">
        <li className={`nav-item ${currentScreen === 'dashboard' ? 'active' : ''}`}>
          <button onClick={() => onNavigate('dashboard')}>
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path>
            </svg>
            <span className="nav-label">Records Board</span>
          </button>
        </li>

        {showAddEntry && (
          <li className={`nav-item ${currentScreen === 'entryForm' ? 'active' : ''}`}>
            <button onClick={() => onNavigate('entryForm')}>
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <span className="nav-label">Log Incident</span>
            </button>
          </li>
        )}

        {showReports && (
          <li className={`nav-item ${currentScreen === 'reports' ? 'active' : ''}`}>
            <button onClick={() => onNavigate('reports')}>
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z"></path>
              </svg>
              <span className="nav-label">Analytics</span>
            </button>
          </li>
        )}
      </ul>

      {/* User Section */}
      <div className="user-profile">
        <div className="user-profile-details">
          <div className="user-avatar">
            {user.role[0]}
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 600 }}>{user.role}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user.email}
            </div>
          </div>
        </div>
        <button 
          onClick={onLogout} 
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-color)',
            background: 'transparent',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 700,
            color: 'var(--danger-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            marginTop: '8px',
            transition: 'all var(--transition-fast)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--danger-light)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = 'var(--border-color)';
          }}
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
          </svg>
          Sign Out
        </button>
      </div>
    </nav>
  );
}
