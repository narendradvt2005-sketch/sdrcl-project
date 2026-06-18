import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App';

export default function DetailView({ user, recordId, onBack, onEdit, onStatusChangeSuccess, token, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusComments, setStatusComments] = useState('');
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [nextTargetStatus, setNextTargetStatus] = useState('');

  const fetchRecordDetails = () => {
    setLoading(true);
    fetch(`${API_BASE_URL}/api/student_disciplinary_record_counsel/${recordId}/detail`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (res.status === 401) {
          onLogout();
          throw new Error('Unauthorized session expired');
        }
        if (!res.ok) throw new Error('Failed to load record details and timeline');
        return res.json();
      })
      .then(json => {
        setData(json);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    if (recordId) {
      fetchRecordDetails();
    }
  }, [recordId]);

  const handleStatusTransition = async (targetStatus) => {
    // If transitioning to Completed or Archived, prompt for comments & validation
    setNextTargetStatus(targetStatus);
    setStatusComments('');
    
    // Check constraints before showing comment modal
    if (data.record.severity === 'High' && (targetStatus === 'Completed' || targetStatus === 'Archived')) {
      const hasParentMeeting = data.record.parent_meetings && data.record.parent_meetings.trim().length > 5;
      if (!hasParentMeeting) {
        alert('⚠️ High severity records cannot be completed or archived without parent meeting details recorded. Please edit the record to add parent meeting details.');
        return;
      }
    }

    if (targetStatus === 'Completed') {
      const hasActionPlan = data.record.improvement_action_plans && data.record.improvement_action_plans.trim().length >= 15;
      if (!hasActionPlan) {
        alert('⚠️ An improvement action plan (minimum 15 characters) must be defined before marking this case as Completed. Please edit the record to add the action plan.');
        return;
      }
    }

    setShowStatusModal(true);
  };

  const submitStatusTransition = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/student_disciplinary_record_counsel/${recordId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: nextTargetStatus,
          comments: statusComments
        })
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      const resJson = await response.json();
      if (!response.ok) {
        throw new Error(resJson.message || 'Status transition failed on server');
      }

      setShowStatusModal(false);
      onStatusChangeSuccess(resJson.record, nextTargetStatus);
      fetchRecordDetails(); // Reload record
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Retrieving case detail logs...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
        <svg width="48" height="48" fill="none" stroke="var(--danger)" strokeWidth="1.5" viewBox="0 0 24 24" style={{ marginBottom: '16px', display: 'inline-block' }}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
        <h2>Failed to load details</h2>
        <p>{error || 'Record does not exist.'}</p>
        <button className="btn btn-secondary" style={{ marginTop: '20px' }} onClick={onBack}>
          Return to Dashboard
        </button>
      </div>
    );
  }

  const { record, auditLogs } = data;
  const isHighSeverity = record.severity === 'High';
  const isCounsellingOverdue = record.status === 'Active' && ((new Date() - new Date(record.incident_date)) / (1000 * 60 * 60 * 24)) > 7;
  const canEdit = user.role === 'Staff' || user.role === 'Admin';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Action Navigation Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }} className="no-print">
        <button className="btn btn-secondary" onClick={onBack}>
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline-block' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to Board
        </button>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={handlePrint}>
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline-block' }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.82l-.24.03H4.5A2.25 2.25 0 012.25 11.6V8.25A2.25 2.25 0 014.5 6h15A2.25 2.25 0 0121.75 8.25v3.35A2.25 2.25 0 0119.5 13.85h-2l-.24-.03m-10.54 0L7.5 19.5H16.5m-9-5.68h9m0 0v-4.32A2.25 2.25 0 0014.25 7.5h-4.5A2.25 2.25 0 007.5 9.75v4.32z" />
            </svg>
            Print Dossier
          </button>
          {canEdit && (
            <button className="btn btn-primary" onClick={onEdit}>
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline-block' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
              Edit Case details
            </button>
          )}
        </div>
      </div>

      {/* Case Dossier Summary Card */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: 800 }}>{record.student_name}</h2>
            <div style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>ID: {record.student_id} | Campus: {record.campus}</div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span className={`badge badge-${record.severity.toLowerCase()}`}>
              {record.severity} Severity
            </span>
            <span className={`badge badge-${record.status.toLowerCase().replace(/ /g, '-')}`}>
              {record.status}
            </span>
          </div>
        </div>

        <div className="form-grid" style={{ marginBottom: '0' }}>
          <div>
            <strong style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Incident Date</strong>
            <p style={{ fontSize: '16px', fontWeight: 600, marginTop: '4px' }}>
              {new Date(record.incident_date).toLocaleDateString('en-US', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
              })}
            </p>
          </div>
          <div>
            <strong style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Log Registered On</strong>
            <p style={{ fontSize: '16px', fontWeight: 600, marginTop: '4px' }}>
              {new Date(record.created_at).toLocaleString('en-US', {
                year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
              })}
            </p>
          </div>
        </div>

        {isCounsellingOverdue && (
          <div style={{
            background: 'var(--danger-light)',
            color: 'var(--danger-text)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            marginTop: '20px',
            fontWeight: 700,
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            Warning: This active incident is overdue for counselling. It has been active for more than 7 days without a status transition.
          </div>
        )}
      </div>

      {/* Disciplinary Details Tabs */}
      <div className="glass-card">
        <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px', display: 'flex', alignItems: 'center' }}>
          <svg width="20" height="20" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24" style={{ marginRight: '8px' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
          Disciplinary Dossier Content
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h4 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '6px' }}>Misconduct Behavioral Incidents</h4>
            <div style={{ whiteSpace: 'pre-wrap', background: 'rgba(0,0,0,0.05)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              {record.misconduct_incidents}
            </div>
          </div>

          <div>
            <h4 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '6px' }}>Counselling Intervention Logs</h4>
            <div style={{ whiteSpace: 'pre-wrap', background: 'rgba(0,0,0,0.05)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', minHeight: '60px' }}>
              {record.counselling_sessions || 'No counselling notes recorded yet.'}
            </div>
          </div>

          <div>
            <h4 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '6px' }}>Attending Parent Meetings</h4>
            <div style={{ whiteSpace: 'pre-wrap', background: 'rgba(0,0,0,0.05)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', minHeight: '60px' }}>
              {record.parent_meetings || 'No parent meeting notes recorded yet.'}
            </div>
          </div>

          <div>
            <h4 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '6px' }}>Improvement Action Plan</h4>
            <div style={{ whiteSpace: 'pre-wrap', background: 'rgba(0,0,0,0.05)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', minHeight: '60px' }}>
              {record.improvement_action_plans || 'No behavior improvement action plan recorded yet.'}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Status Transitions Panel (For staff/admin only) */}
      {canEdit && (
        <div className="glass-card no-print">
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px', display: 'flex', alignItems: 'center' }}>
            <svg width="20" height="20" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24" style={{ marginRight: '8px' }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
            </svg>
            Quick State Transition Workflow
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Change the current workflow state directly. The system verifies business guidelines based on severity and details filled.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary"
              disabled={record.status === 'Active'}
              onClick={() => handleStatusTransition('Active')}
            >
              Set Active
            </button>
            <button
              className="btn btn-secondary"
              disabled={record.status === 'Under Counselling'}
              onClick={() => handleStatusTransition('Under Counselling')}
            >
              Start Counselling
            </button>
            <button
              className="btn btn-secondary"
              disabled={record.status === 'Parent Meeting Scheduled'}
              onClick={() => handleStatusTransition('Parent Meeting Scheduled')}
            >
              Schedule Parent Meeting
            </button>
            <button
              className="btn btn-primary"
              style={{ background: 'var(--success)', color: 'white' }}
              disabled={record.status === 'Completed'}
              onClick={() => handleStatusTransition('Completed')}
            >
              Resolve / Complete Case
            </button>
            <button
              className="btn btn-secondary"
              disabled={record.status === 'Archived'}
              onClick={() => handleStatusTransition('Archived')}
            >
              Archive Record
            </button>
          </div>
        </div>
      )}

      {/* Audit Logs History Timeline */}
      <div className="glass-card">
        <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px', display: 'flex', alignItems: 'center' }}>
          <svg width="20" height="20" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24" style={{ marginRight: '8px' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Audit Log & Case Progress Timeline
        </h3>
        
        {auditLogs.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>No audit history available for this record.</p>
        ) : (
          <div className="timeline">
            {auditLogs.map((log) => (
              <div className="timeline-item" key={log.id}>
                <div className="timeline-dot">
                  {log.action === 'CREATE' ? (
                    <svg width="14" height="14" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                  ) : log.action === 'UPDATE_STATUS' ? (
                    <svg width="14" height="14" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                  ) : (
                    <svg width="14" height="14" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                    </svg>
                  )}
                </div>
                <div className="timeline-content">
                  <div className="timeline-header">
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      {log.action === 'CREATE' && 'Case Opened'}
                      {log.action === 'UPDATE_STATUS' && 'Status Transitioned'}
                      {log.action === 'EDIT_RECORD' && 'Details Modified'}
                    </span>
                    <span>
                      {new Date(log.created_at).toLocaleString('en-US', {
                        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <div style={{ fontSize: '14px', marginTop: '8px' }}>
                    <strong>Performed By:</strong> {log.changed_by}
                  </div>
                  {log.old_status && (
                    <div style={{ fontSize: '13px', marginTop: '4px', color: 'var(--text-secondary)' }}>
                      <strong>Status Transition:</strong> {log.old_status} → {log.new_status}
                    </div>
                  )}
                  {log.comments && (
                    <div style={{ fontSize: '14px', marginTop: '8px', background: 'rgba(0,0,0,0.02)', padding: '8px 12px', borderRadius: '4px', borderLeft: '3px solid var(--primary)', fontStyle: 'italic' }}>
                      &ldquo;{log.comments}&rdquo;
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status Transition Comment Modal Dialogue */}
      {showStatusModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          backdropFilter: 'blur(4px)'
        }}>
          <div className="glass-card" style={{ width: '480px', background: 'var(--bg-app)' }}>
            <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="20" height="20" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Confirm Status Transition
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Confirm setting the status to <strong>{nextTargetStatus}</strong>. Please provide comments explaining the reason for this transition.
            </p>
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label">Audit Comments</label>
              <textarea
                className="form-control"
                style={{ minHeight: '80px' }}
                placeholder="e.g. Completed initial counselling sessions and parents reviewed agreement plans..."
                value={statusComments}
                onChange={(e) => setStatusComments(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={submitStatusTransition}>
                Confirm Change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
