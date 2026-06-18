import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App';

export default function Reports({ user, token, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/reports/summary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 401) {
        onLogout();
        return;
      }
      if (response.ok) {
        const json = await response.json();
        setData(json);
      }
    } catch (err) {
      console.error('Error fetching reports summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleExportCSV = async () => {
    try {
      // Fetch all records without pagination limits
      const res = await fetch(`${API_BASE_URL}/api/student_disciplinary_record_counsel?limit=1000`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const json = await res.json();
      const records = json.records || [];

      if (records.length === 0) {
        alert('No records available to export.');
        return;
      }

      // Filter by dates if selected
      let filtered = [...records];
      if (dateRange.start) {
        filtered = filtered.filter(r => new Date(r.incident_date) >= new Date(dateRange.start));
      }
      if (dateRange.end) {
        filtered = filtered.filter(r => new Date(r.incident_date) <= new Date(dateRange.end));
      }

      // Generate CSV Content
      const headers = ['ID', 'Student Name', 'Student ID', 'Campus', 'Incident Date', 'Severity', 'Status', 'Misconduct Incidents', 'Counselling Sessions', 'Parent Meetings', 'Improvement Action Plan', 'Created At'];
      const csvRows = [headers.join(',')];

      filtered.forEach(r => {
        const row = [
          `"${r.id}"`,
          `"${r.student_name.replace(/"/g, '""')}"`,
          `"${r.student_id.replace(/"/g, '""')}"`,
          `"${r.campus.replace(/"/g, '""')}"`,
          `"${r.incident_date}"`,
          `"${r.severity}"`,
          `"${r.status}"`,
          `"${(r.misconduct_incidents || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
          `"${(r.counselling_sessions || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
          `"${(r.parent_meetings || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
          `"${(r.improvement_action_plans || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
          `"${r.created_at}"`
        ];
        csvRows.push(row.join(','));
      });

      const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvRows.join('\n'));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', csvContent);
      downloadAnchor.setAttribute('download', `SDRCL_Incident_Report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      document.body.removeChild(downloadAnchor);
    } catch (error) {
      console.error('CSV Export Error:', error);
      alert('Failed to export CSV file.');
    }
  };

  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Loading analytics reports...</p>
      </div>
    );
  }

  if (!data) return <p>No data available.</p>;

  const { statusCounts, severityCounts, campusCounts, trend } = data;

  // Maximum value for scaling charts
  const maxCampusVal = Math.max(...Object.values(campusCounts), 1);
  const maxSeverityVal = Math.max(...Object.values(severityCounts), 1);
  const maxTrendVal = Math.max(...trend.map(t => t.count), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Date Filter & Export Header */}
      <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
            <span className="form-label" style={{ whiteSpace: 'nowrap' }}>Start Date:</span>
            <input 
              type="date" 
              className="form-control" 
              style={{ padding: '6px 12px' }} 
              value={dateRange.start}
              onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))}
            />
          </div>
          <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
            <span className="form-label" style={{ whiteSpace: 'nowrap' }}>End Date:</span>
            <input 
              type="date" 
              className="form-control" 
              style={{ padding: '6px 12px' }} 
              value={dateRange.end}
              onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))}
            />
          </div>
          {(dateRange.start || dateRange.end) && (
            <button 
              className="btn btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '13px' }}
              onClick={() => setDateRange({ start: '', end: '' })}
            >
              Reset Filters
            </button>
          )}
        </div>

        <button className="btn btn-primary" onClick={handleExportCSV}>
          📥 Export CSV Summary
        </button>
      </div>

      {/* Grid Layout for Analytics Charts */}
      <div className="report-grid">
        
        {/* Campus Distribution Bar Chart */}
        <div className="glass-card">
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}>
            🏢 Incidents by Campus Branch
          </h3>
          <div className="chart-placeholder">
            {['Hyderabad', 'Warangal', 'Karimnagar', 'Nizamabad'].map(campus => {
              const count = campusCounts[campus] || 0;
              const percent = (count / maxCampusVal) * 80; // Scale to max 80% height
              return (
                <div className="chart-bar-container" key={campus}>
                  <span style={{ fontSize: '12px', fontWeight: 700 }}>{count}</span>
                  <div className="chart-bar" style={{ height: `${Math.max(percent, 5)}%` }}></div>
                  <span className="chart-bar-label">{campus}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Severity Distribution Card */}
        <div className="glass-card">
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}>
            📊 Severity Ratio
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '16px' }}>
            {['Low', 'Medium', 'High'].map(level => {
              const count = severityCounts[level] || 0;
              const maxVal = Object.values(severityCounts).reduce((a, b) => a + b, 0) || 1;
              const percent = (count / maxVal) * 100;
              
              let barColor = 'var(--success)';
              if (level === 'Medium') barColor = 'var(--warning)';
              if (level === 'High') barColor = 'var(--danger)';

              return (
                <div key={level}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', fontWeight: 600 }}>
                    <span>{level} Severity</span>
                    <span>{count} cases ({percent.toFixed(0)}%)</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--border-color)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${percent}%`, background: barColor, borderRadius: 'var(--radius-full)' }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 30-Day Trend Timeline SVG line chart */}
        <div className="glass-card" style={{ gridColumn: 'span 2' }}>
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}>
            📈 Incident Log Trend History (Last 30 Days)
          </h3>
          
          {trend.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic', padding: '40px 0', textAlign: 'center' }}>No trend timeline records found.</p>
          ) : (
            <div className="chart-svg-container">
              <svg viewBox="0 0 800 250" style={{ width: '100%', height: '100%' }}>
                {/* Grid Lines */}
                <line x1="50" y1="50" x2="750" y2="50" className="chart-grid-line" />
                <line x1="50" y1="110" x2="750" y2="110" className="chart-grid-line" />
                <line x1="50" y1="170" x2="750" y2="170" className="chart-grid-line" />
                <line x1="50" y1="220" x2="750" y2="220" style={{ stroke: 'var(--border-color)', strokeWidth: '2px' }} />

                {/* Draw line */}
                {(() => {
                  const points = trend.map((t, index) => {
                    const x = 50 + (index * (700 / Math.max(trend.length - 1, 1)));
                    // Invert y: y220 is bottom, y50 is top
                    const y = 220 - ((t.count / maxTrendVal) * 150);
                    return { x, y };
                  });

                  const dPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                  const areaPath = points.length > 0 
                    ? `${dPath} L ${points[points.length - 1].x} 220 L ${points[0].x} 220 Z` 
                    : '';

                  return (
                    <>
                      {areaPath && <path d={areaPath} className="chart-svg-area" />}
                      {dPath && <path d={dPath} className="chart-svg-line" />}
                      
                      {/* Nodes */}
                      {points.map((p, i) => (
                        <g key={i}>
                          <circle 
                            cx={p.x} 
                            cy={p.y} 
                            r="5" 
                            fill="var(--bg-app)" 
                            stroke="var(--primary)" 
                            strokeWidth="3" 
                            style={{ cursor: 'pointer' }}
                          />
                          {/* Label count */}
                          <text 
                            x={p.x} 
                            y={p.y - 10} 
                            textAnchor="middle" 
                            fill="var(--text-primary)" 
                            fontSize="10" 
                            fontWeight="bold"
                          >
                            {trend[i].count}
                          </text>
                          {/* Date Label */}
                          <text 
                            x={p.x} 
                            y="240" 
                            textAnchor="middle" 
                            fill="var(--text-secondary)" 
                            fontSize="9"
                          >
                            {new Date(trend[i].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
