import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../App';
import CustomSelect from './CustomSelect';

export default function EntryForm({ user, recordId, editMode, onSuccess, onCancel, token, onLogout }) {
  const [formData, setFormData] = useState({
    student_name: '',
    student_id: '',
    campus: 'Hyderabad',
    incident_date: new Date().toISOString().split('T')[0],
    misconduct_incidents: '',
    severity: 'Low',
    counselling_sessions: '',
    parent_meetings: '',
    improvement_action_plans: '',
    status: 'Active'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [previousIncidentsMsg, setPreviousIncidentsMsg] = useState('');

  // Fetch record on editMode
  useEffect(() => {
    if (editMode && recordId && token) {
      setLoading(true);
      fetch(`${API_BASE_URL}/api/student_disciplinary_record_counsel/${recordId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => {
          if (res.status === 401) {
            onLogout();
            throw new Error('Unauthorized session expired');
          }
          if (!res.ok) throw new Error('Failed to load record details');
          return res.json();
        })
        .then(data => {
          // Format date for input field
          const formattedDate = data.incident_date ? data.incident_date.split('T')[0] : '';
          setFormData({
            ...data,
            incident_date: formattedDate
          });
          setLoading(false);
        })
        .catch(err => {
          console.error(err);
          setError(err.message);
          setLoading(false);
        });
    }
  }, [editMode, recordId, token]);

  // Check student previous records count to advise staff
  useEffect(() => {
    if (!editMode && formData.student_id.trim().length > 2 && token) {
      const delayDebounce = setTimeout(() => {
        fetch(`${API_BASE_URL}/api/student_disciplinary_record_counsel?search=${formData.student_id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
          .then(res => {
            if (res.status === 401) {
              onLogout();
              throw new Error('Unauthorized session expired');
            }
            return res.json();
          })
          .then(data => {
            const count = data.records.filter(r => r.student_id === formData.student_id && r.status !== 'Completed' && r.status !== 'Archived').length;
            if (count >= 2) {
              setPreviousIncidentsMsg(`Repeat Offender detected: Student has ${count} active incidents. New log will be automatically escalated to HIGH severity.`);
            } else {
              setPreviousIncidentsMsg('');
            }
          })
          .catch(() => {});
      }, 500);

      return () => clearTimeout(delayDebounce);
    }
  }, [formData.student_id, editMode, token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Client-side validations
    if (!formData.student_name.trim() || !formData.student_id.trim() || !formData.misconduct_incidents.trim() || !formData.incident_date) {
      setError('Please fill in all required fields marked with *');
      setLoading(false);
      return;
    }

    // Business Rule 3: High severity parent meeting constraint
    if (formData.severity === 'High' && (formData.status === 'Completed' || formData.status === 'Archived')) {
      if (!formData.parent_meetings || formData.parent_meetings.trim().length < 5) {
        setError('High severity cases cannot be Completed or Archived without documented Parent Meeting notes.');
        setLoading(false);
        return;
      }
    }

    // Business Rule 5: Action plan description validation
    if (formData.status === 'Completed') {
      if (!formData.improvement_action_plans || formData.improvement_action_plans.trim().length < 15) {
        setError('A descriptive Improvement Action Plan (minimum 15 characters) is required to resolve/complete this case.');
        setLoading(false);
        return;
      }
    }

    try {
      const url = editMode 
        ? `${API_BASE_URL}/api/student_disciplinary_record_counsel/${recordId}` 
        : `${API_BASE_URL}/api/student_disciplinary_record_counsel`;
      
      const method = editMode ? 'PUT' : 'POST';
      const body = {
        ...formData,
        userEmail: user.email
      };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      const resData = await response.json();
      
      if (!response.ok) {
        throw new Error(resData.message || 'Operation failed on server');
      }

      onSuccess(resData.record, editMode ? 'edit' : 'create');
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading && editMode) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Loading record details...</p>
      </div>
    );
  }

  return (
    <div className="glass-card" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <svg width="24" height="24" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
        {editMode ? 'Edit Disciplinary Log Details' : 'New Incident Disciplinary Record'}
      </h2>

      {error && (
        <div style={{
          background: 'var(--danger-light)',
          color: 'var(--danger-text)',
          padding: '12px 16px',
          borderRadius: 'var(--radius-md)',
          marginBottom: '20px',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          fontWeight: 600,
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          {error}
        </div>
      )}

      {previousIncidentsMsg && (
        <div style={{
          background: 'var(--warning-light)',
          color: 'var(--warning-text)',
          padding: '12px 16px',
          borderRadius: 'var(--radius-md)',
          marginBottom: '20px',
          fontWeight: 600,
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          {previousIncidentsMsg}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Student Full Name *</label>
            <input 
              type="text" 
              className="form-control" 
              name="student_name" 
              value={formData.student_name}
              onChange={handleChange}
              placeholder="e.g. Rajesh Kumar" 
              required
              disabled={editMode} // Keep identity lock on edits
            />
          </div>

          <div className="form-group">
            <label className="form-label">Student ID / Reg No *</label>
            <input 
              type="text" 
              className="form-control" 
              name="student_id" 
              value={formData.student_id}
              onChange={handleChange}
              placeholder="e.g. SGI2026042" 
              required
              disabled={editMode}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Campus Branch *</label>
            <CustomSelect
              name="campus"
              value={formData.campus}
              onChange={handleChange}
              disabled={editMode}
              options={[
                { value: 'Hyderabad', label: 'Hyderabad Campus' },
                { value: 'Warangal', label: 'Warangal Campus' },
                { value: 'Karimnagar', label: 'Karimnagar Campus' },
                { value: 'Nizamabad', label: 'Nizamabad Campus' }
              ]}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Incident Date *</label>
            <input 
              type="date" 
              className="form-control" 
              name="incident_date" 
              value={formData.incident_date}
              onChange={handleChange}
              required
              disabled={editMode}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Severity Assessment *</label>
            <CustomSelect
              name="severity"
              value={formData.severity}
              onChange={handleChange}
              options={[
                { value: 'Low', label: 'Low Severity (Minor infraction)' },
                { value: 'Medium', label: 'Medium Severity (Repeated or moderate infraction)' },
                { value: 'High', label: 'High Severity (Major policy violation)' }
              ]}
            />
          </div>

          {editMode && (
            <div className="form-group">
              <label className="form-label">Case Status *</label>
              <CustomSelect
                name="status"
                value={formData.status}
                onChange={handleChange}
                options={[
                  { value: 'Active', label: 'Active' },
                  { value: 'Under Counselling', label: 'Under Counselling' },
                  { value: 'Parent Meeting Scheduled', label: 'Parent Meeting Scheduled' },
                  { value: 'Completed', label: 'Completed (Resolved)' },
                  { value: 'Archived', label: 'Archived' }
                ]}
              />
            </div>
          )}

          <div className="form-group full-width">
            <label className="form-label">Misconduct / Behavioral Incident Details *</label>
            <textarea 
              className="form-control" 
              name="misconduct_incidents" 
              value={formData.misconduct_incidents}
              onChange={handleChange}
              placeholder="Describe the incident occurrence details, witnesses, and immediate observations..."
              required
            />
          </div>

          {editMode && (
            <>
              <div className="form-group full-width">
                <label className="form-label">Counselling Session Logs</label>
                <textarea 
                  className="form-control" 
                  name="counselling_sessions" 
                  value={formData.counselling_sessions}
                  onChange={handleChange}
                  placeholder="Record summary dates and notes of counselling interventions conducted..."
                />
              </div>

              <div className="form-group full-width">
                <label className="form-label">Parent Meeting Logs {formData.severity === 'High' && '*'}</label>
                <textarea 
                  className="form-control" 
                  name="parent_meetings" 
                  value={formData.parent_meetings}
                  onChange={handleChange}
                  placeholder="Provide date, attending parents names, discussion details, and parent agreement signatures..."
                />
                {formData.severity === 'High' && (
                  <span style={{ fontSize: '11px', color: 'var(--danger-text)', fontWeight: 600 }}>
                    * Mandatory for High Severity cases before resolving/marking completed.
                  </span>
                )}
              </div>

              <div className="form-group full-width">
                <label className="form-label">Improvement Action Plan {formData.status === 'Completed' && '*'}</label>
                <textarea 
                  className="form-control" 
                  name="improvement_action_plans" 
                  value={formData.improvement_action_plans}
                  onChange={handleChange}
                  placeholder="Outline behavior modification steps, deadlines, and tracking periods..."
                />
                {formData.status === 'Completed' && (
                  <span style={{ fontSize: '11px', color: 'var(--success-text)', fontWeight: 600 }}>
                    * Mandatory (min 15 characters) before marking case as Completed.
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Processing...' : editMode ? 'Update Log' : 'Log Incident'}
          </button>
        </div>
      </form>
    </div>
  );
}
