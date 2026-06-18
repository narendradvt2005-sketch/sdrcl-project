import React from 'react';

export default function MetricsWidget({ stats, onSelectMetric }) {
  return (
    <div className="metrics-grid">
      {/* Total Cases Card */}
      <div 
        className="glass-card metric-card total" 
        onClick={() => onSelectMetric && onSelectMetric('total')} 
        style={{ cursor: 'pointer' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Total Case Logs
          </span>
          <svg width="20" height="20" fill="none" stroke="var(--info)" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
        </div>
        <div className="metric-value" style={{ color: 'var(--info)' }}>{stats.totalRecords}</div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Registered incidents across campuses</div>
      </div>

      {/* Active Cases Card */}
      <div 
        className="glass-card metric-card active" 
        onClick={() => onSelectMetric && onSelectMetric('active')} 
        style={{ cursor: 'pointer' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Active Cases
          </span>
          <svg width="20" height="20" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>
        <div className="metric-value" style={{ color: 'var(--primary)' }}>
          {stats.activeCases}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Under tracking or counselling</div>
      </div>

      {/* Completed Cases Card */}
      <div 
        className="glass-card metric-card completed" 
        onClick={() => onSelectMetric && onSelectMetric('completed')} 
        style={{ cursor: 'pointer' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Completed Cases
          </span>
          <svg width="20" height="20" fill="none" stroke="var(--success)" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0110 21a3.745 3.745 0 01-3.296-1.043 3.745 3.745 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.745 3.745 0 013.296-1.043A3.745 3.745 0 0114 3a3.745 3.745 0 013.296 1.043 3.745 3.745 0 013.296 1.043 3.745 3.745 0 011.043 3.296A3.745 3.745 0 0121 12z" />
          </svg>
        </div>
        <div className="metric-value" style={{ color: 'var(--success)' }}>
          {stats.completedCases}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Resolved with action plan</div>
      </div>

      {/* Overdue Cases Card */}
      <div 
        className="glass-card metric-card overdue" 
        onClick={() => onSelectMetric && onSelectMetric('overdue')} 
        style={{ cursor: 'pointer' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Overdue Cases
          </span>
          <svg width="20" height="20" fill="none" stroke="var(--danger)" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="metric-value" style={{ color: 'var(--danger)' }}>
          {stats.overdueCases}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Active for more than 7 days</div>
      </div>
    </div>
  );
}
