import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App';
import CustomSelect from './CustomSelect';

export default function Dashboard({ 
  user, onViewRecord, onEditRecord, onCreateRecord,
  activeTab, setActiveTab,
  search, setSearch,
  campusFilter, setCampusFilter,
  severityFilter, setSeverityFilter,
  showOnlyOverdue, setShowOnlyOverdue,
  token, onLogout
}) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const statusParam = activeTab === 'All' ? '' : `&status=${activeTab}`;
      const searchParam = search ? `&search=${search}` : '';
      const campusParam = campusFilter === 'All' ? '' : `&campus=${campusFilter}`;
      const severityParam = severityFilter === 'All' ? '' : `&severity=${severityFilter}`;
      
      const response = await fetch(`${API_BASE_URL}/api/student_disciplinary_record_counsel?page=${page}&limit=10${statusParam}${searchParam}${campusParam}${severityParam}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 401) {
        onLogout();
        return;
      }
      if (response.ok) {
        const data = await response.json();
        setRecords(data.records);
        setTotalPages(data.pagination.totalPages);
        setTotalRecords(data.pagination.total);
      }
    } catch (err) {
      console.error('Error fetching records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [activeTab, page, campusFilter, severityFilter]);

  // Handle Search Input Debounce/Trigger
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      setPage(1);
      fetchRecords();
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [search]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [activeTab, campusFilter, severityFilter, showOnlyOverdue]);

  const handleTabChange = (status) => {
    setActiveTab(status);
    setPage(1);
  };

  const isOverdue = (dateStr, status) => {
    if (status !== 'Active') return false;
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = (now - date) / (1000 * 60 * 60 * 24);
    return diffDays > 7;
  };

  const canEdit = user.role === 'Staff' || user.role === 'Admin';
  
  const displayedRecords = showOnlyOverdue 
    ? records.filter(r => isOverdue(r.incident_date, r.status))
    : records;

  return (
    <div className="glass-card" style={{ width: '100%' }}>
      {/* Search and Tabs */}
      <div className="dashboard-actions">
        <div className="tabs-container">
          {['All', 'Active', 'Under Counselling', 'Parent Meeting Scheduled', 'Completed', 'Archived'].map((tab) => (
            <button
              key={tab}
              className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => handleTabChange(tab)}
            >
              {tab === 'Parent Meeting Scheduled' ? 'Parent Meeting' : tab}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div className="search-container">
            <svg width="16" height="16" fill="none" stroke="var(--text-secondary)" strokeWidth="2.5" viewBox="0 0 24 24" style={{ marginRight: '8px' }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.637 10.637z" />
            </svg>
            <input
              type="text"
              className="search-input"
              placeholder="Search Student Name, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {canEdit && (
            <button className="btn btn-primary" onClick={onCreateRecord}>
              + Log Case
            </button>
          )}
        </div>
      </div>

      {/* Filters Row (All requested features: Campus/Severity filters) */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', alignItems: 'center', flexWrap: 'wrap' }} className="no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: 'var(--radius-md)' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>Campus:</span>
          <CustomSelect
            variant="inline"
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All Campuses' },
              { value: 'Hyderabad', label: 'Hyderabad' },
              { value: 'Warangal', label: 'Warangal' },
              { value: 'Karimnagar', label: 'Karimnagar' },
              { value: 'Nizamabad', label: 'Nizamabad' }
            ]}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: 'var(--radius-md)' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>Severity:</span>
          <CustomSelect
            variant="inline"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All Severities' },
              { value: 'Low', label: 'Low' },
              { value: 'Medium', label: 'Medium' },
              { value: 'High', label: 'High' }
            ]}
          />
        </div>

        {showOnlyOverdue && (
          <div style={{
            fontSize: '12px',
            fontWeight: 700,
            background: 'var(--danger-light)',
            color: 'var(--danger-text)',
            padding: '6px 12px',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span>🚨 Overdue Filter Active</span>
            <button 
              style={{ border: 'none', background: 'transparent', color: 'var(--danger-text)', cursor: 'pointer', fontWeight: 'bold' }}
              onClick={() => setShowOnlyOverdue(false)}
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="spinner-container">
          <div className="spinner"></div>
          <p>Retrieving case records...</p>
        </div>
      ) : displayedRecords.length === 0 ? (
        <div className="empty-state">
          <svg width="48" height="48" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" viewBox="0 0 24 24" style={{ marginBottom: '16px' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 13.5h3.86a2.25 2.25 0 012.008 1.24l.885 1.77a2.25 2.25 0 002.007 1.24h1.98a2.25 2.25 0 002.007-1.24l.885-1.77a2.25 2.25 0 012.007-1.24h3.86m-18 0h18m-18 0V7.5A2.25 2.25 0 015.25 5.25h13.5A2.25 2.25 0 0121 7.5v6m-18 0v5.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V13.5" />
          </svg>
          <h3>No Case Logs Found</h3>
          <p>{showOnlyOverdue ? 'There are no active records currently overdue for counselling.' : 'No disciplinary records match your current criteria/filters.'}</p>
          {canEdit && !showOnlyOverdue && (
            <button className="btn btn-secondary" onClick={onCreateRecord}>
              Create First Record
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Student Info</th>
                  <th>Campus</th>
                  <th>Incident Date</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayedRecords.map((record) => {
                  const overdue = isOverdue(record.incident_date, record.status);
                  return (
                    <tr key={record.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: '15px' }}>{record.student_name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{record.student_id}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '14px', fontWeight: 500 }}>{record.campus}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '14px' }}>
                          {new Date(record.incident_date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${record.severity.toLowerCase()}`}>
                          {record.severity}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                          <span className={`badge badge-${record.status.toLowerCase().replace(/ /g, '-')}`}>
                            {record.status}
                          </span>
                          {overdue && (
                            <span style={{
                              fontSize: '10px',
                              background: 'var(--danger-light)',
                              color: 'var(--danger-text)',
                              padding: '4px 8px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                              </svg>
                              OVERDUE &gt;7d
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '13px' }}
                            onClick={() => onViewRecord(record.id)}
                          >
                            View
                          </button>
                          {canEdit && (
                            <button
                              className="btn btn-primary"
                              style={{ padding: '6px 12px', fontSize: '13px' }}
                              onClick={() => onEditRecord(record.id)}
                            >
                              Edit
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="pagination-container">
            <div className="pagination-info">
              Showing Page {page} of {totalPages} ({totalRecords} records found)
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary"
                style={{ padding: '6px 12px' }}
                disabled={page === 1}
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
              >
                Previous
              </button>
              <button
                className="btn btn-secondary"
                style={{ padding: '6px 12px' }}
                disabled={page === totalPages}
                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
