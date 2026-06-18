import React, { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import Dashboard from './components/Dashboard';
import EntryForm from './components/EntryForm';
import DetailView from './components/DetailView';
import Reports from './components/Reports';
import MetricsWidget from './components/MetricsWidget';
import Login from './components/Login';

export const API_BASE_URL = window.location.port === '3000'
  ? 'http://localhost:5000'
  : window.location.origin;

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [token, setToken] = useState(() => localStorage.getItem('sdrcl_token') || null);
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('sdrcl_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [isAutoLoggingIn, setIsAutoLoggingIn] = useState(() => {
    const storedToken = localStorage.getItem('sdrcl_token');
    const storedUser = localStorage.getItem('sdrcl_user');
    return !(storedToken && storedUser);
  });
  const [currentScreen, setCurrentScreen] = useState('dashboard'); // 'dashboard', 'entryForm', 'detailView', 'reports', 'auditLogs'
  const [selectedRecordId, setSelectedRecordId] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [stats, setStats] = useState({ totalRecords: 0, activeCases: 0, completedCases: 0, overdueCases: 0 });
  const [toast, setToast] = useState(null);

  // Lifted Dashboard Filter States
  const [activeTab, setActiveTab] = useState('All');
  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [showOnlyOverdue, setShowOnlyOverdue] = useState(false);

  // Live Notification Log System (Prepopulated with active sample audit activities)
  const [showNotificationDrawer, setShowNotificationDrawer] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, type: 'alert', message: 'System database abstraction layer initialized in JSON portable mode.', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString() },
    { id: 2, type: 'email', message: 'Email dispatched to hyderabad.dean@srigowthami.edu: Automated campus active records log summary updated.', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString() },
    { id: 3, type: 'alert', message: 'Automated policy checker verified 24 active cases logs across campuses.', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString() }
  ]);

  const addNotification = (type, message) => {
    setNotifications(prev => [
      { id: Date.now(), type, message, timestamp: new Date().toISOString() },
      ...prev
    ]);
  };

  // Initialize theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Toast auto-clear
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Background Auto-login
  useEffect(() => {
    if (isAutoLoggingIn) {
      const performAutoLogin = async () => {
        try {
          const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'staff@srigowthami.edu', password: 'password123' })
          });
          const data = await response.json();
          if (response.ok) {
            handleLogin(data.token, data.user);
            setIsAutoLoggingIn(false);
          } else {
            console.error('Auto-login failed:', data.message);
            setTimeout(performAutoLogin, 3000);
          }
        } catch (err) {
          console.error('Auto-login connection error:', err);
          setTimeout(performAutoLogin, 3000);
        }
      };
      performAutoLogin();
    }
  }, [isAutoLoggingIn]);

  const handleLogin = (jwtToken, userObj) => {
    localStorage.setItem('sdrcl_token', jwtToken);
    localStorage.setItem('sdrcl_user', JSON.stringify(userObj));
    setToken(jwtToken);
    setUser(userObj);
  };

  const handleLogout = () => {
    localStorage.removeItem('sdrcl_token');
    localStorage.removeItem('sdrcl_user');
    setToken(null);
    setUser(null);
    setCurrentScreen('dashboard');
    setIsAutoLoggingIn(true);
    showToast('Logged out successfully.', 'info');
  };

  // Fetch metrics counts
  const fetchStats = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/dashboard/summary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching dashboard summary stats:', error);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStats();
    }
  }, [currentScreen, token]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const handleRoleChange = async (targetRole) => {
    let email = '';
    if (targetRole === 'Staff') email = 'staff@srigowthami.edu';
    else if (targetRole === 'Admin') email = 'admin@srigowthami.edu';
    else if (targetRole === 'Management') email = 'management@srigowthami.edu';

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'password123' })
      });
      const data = await response.json();
      if (response.ok) {
        handleLogin(data.token, data.user);
        showToast(`Simulator: Switched role to ${targetRole}`, 'info');
      } else {
        showToast(`Simulator Error: ${data.message}`, 'danger');
      }
    } catch (err) {
      showToast('Simulator connection failed.', 'danger');
    }
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const navigateToRecord = (id) => {
    setSelectedRecordId(id);
    setEditMode(false);
    setCurrentScreen('detailView');
  };

  const navigateToEditRecord = (id) => {
    setSelectedRecordId(id);
    setEditMode(true);
    setCurrentScreen('entryForm');
  };

  const handleCreateNewRecord = () => {
    setSelectedRecordId(null);
    setEditMode(false);
    setCurrentScreen('entryForm');
  };

  const handleSelectMetricFilter = (metricType) => {
    // Reset filters first
    setCampusFilter('All');
    setSeverityFilter('All');
    setSearch('');
    
    if (metricType === 'total') {
      setActiveTab('All');
      setShowOnlyOverdue(false);
      showToast('Dashboard filter reset to show all records.', 'info');
    } else if (metricType === 'active') {
      setActiveTab('Active');
      setShowOnlyOverdue(false);
      showToast('Dashboard filtered to show Active cases.', 'info');
    } else if (metricType === 'completed') {
      setActiveTab('Completed');
      setShowOnlyOverdue(false);
      showToast('Dashboard filtered to show Completed cases.', 'info');
    } else if (metricType === 'overdue') {
      setActiveTab('Active');
      setShowOnlyOverdue(true);
      showToast('Dashboard filtered to show Overdue cases (>7 days active).', 'info');
    }
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <Dashboard 
            user={user} 
            onViewRecord={navigateToRecord} 
            onEditRecord={navigateToEditRecord} 
            onCreateRecord={handleCreateNewRecord}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            search={search}
            setSearch={setSearch}
            campusFilter={campusFilter}
            setCampusFilter={setCampusFilter}
            severityFilter={severityFilter}
            setSeverityFilter={setSeverityFilter}
            showOnlyOverdue={showOnlyOverdue}
            setShowOnlyOverdue={setShowOnlyOverdue}
            token={token}
            onLogout={handleLogout}
          />
        );
      case 'entryForm':
        return (
          <EntryForm 
            user={user} 
            recordId={selectedRecordId} 
            editMode={editMode} 
            token={token}
            onLogout={handleLogout}
            onSuccess={(record, actionType) => {
              showToast(actionType === 'edit' ? 'Disciplinary log updated successfully.' : 'Disciplinary log created successfully.', 'success');
              
              // Trigger Simulated Notifications & Email Dispatch Log
              if (actionType === 'create') {
                addNotification('alert', `New Case Opened: Student ${record.student_name} (${record.student_id}) at ${record.campus} Campus.`);
                addNotification('email', `Notice email sent to parent of ${record.student_name} at parent.${record.student_id.toLowerCase()}@email.com.`);
                
                // If it was automatically escalated (Repeat Offender)
                if (record.severity === 'High' && record.misconduct_incidents.includes('AUTOMATIC ESCALATION')) {
                  addNotification('alert', `🚨 Repeat Offender automatic escalation fired: Student ${record.student_name} severity raised to HIGH.`);
                  addNotification('email', `Escalation warning email dispatched to ${record.campus.toLowerCase()}.dean@srigowthami.edu.`);
                }
              } else {
                addNotification('alert', `Case Updated: Case dossier details modified for ${record.student_name}.`);
                if (record.status === 'Completed') {
                  addNotification('alert', `✅ Case Resolved: Disciplinary case file for ${record.student_name} marked as Completed.`);
                  addNotification('email', `Resolution summary report emailed to parents and Dean of ${record.campus} campus.`);
                }
              }
              setCurrentScreen('dashboard');
            }} 
            onCancel={() => setCurrentScreen('dashboard')} 
          />
        );
      case 'detailView':
        return (
          <DetailView 
            user={user} 
            recordId={selectedRecordId} 
            onBack={() => setCurrentScreen('dashboard')} 
            onEdit={() => setEditMode(true) || setCurrentScreen('entryForm')} 
            token={token}
            onLogout={handleLogout}
            onStatusChangeSuccess={(record, targetStatus) => {
              showToast('Record status updated successfully.', 'success');
              addNotification('alert', `Status Transitioned: Case ${record.student_name} set to '${targetStatus}'.`);
              if (targetStatus === 'Completed') {
                addNotification('alert', `✅ Case Resolved: Case file for ${record.student_name} marked as Completed.`);
                addNotification('email', `Resolution summary report emailed to parents and Dean of ${record.campus} campus.`);
              }
              fetchStats();
            }}
          />
        );
      case 'reports':
        return <Reports user={user} token={token} onLogout={handleLogout} />;
      default:
        return (
          <Dashboard 
            user={user} 
            onViewRecord={navigateToRecord} 
            onEditRecord={navigateToEditRecord} 
            onCreateRecord={handleCreateNewRecord}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            search={search}
            setSearch={setSearch}
            campusFilter={campusFilter}
            setCampusFilter={setCampusFilter}
            severityFilter={severityFilter}
            setSeverityFilter={setSeverityFilter}
            showOnlyOverdue={showOnlyOverdue}
            setShowOnlyOverdue={setShowOnlyOverdue}
            token={token}
            onLogout={handleLogout}
          />
        );
    }
  };

  if (isAutoLoggingIn || !token || !user) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: 'var(--bg-app)',
        color: 'var(--text-primary)',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        {toast && (
          <div style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 3000,
            background: toast.type === 'success' ? 'var(--success)' : toast.type === 'danger' ? 'var(--danger)' : 'var(--info)',
            color: 'white',
            padding: '12px 24px',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            fontWeight: 600,
            animation: 'slideIn 0.3s ease',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            {toast.type === 'success' ? '✔️' : toast.type === 'danger' ? '⚠️' : 'ℹ️'} {toast.message}
          </div>
        )}
        <div className="glass-card" style={{
          padding: '40px',
          borderRadius: 'var(--radius-lg)',
          textAlign: 'center',
          maxWidth: '400px',
          width: '90%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '24px'
        }}>
          <div style={{ fontSize: '48px' }}>🛡️</div>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px', color: 'var(--primary)' }}>SDRCL Secure Portal</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Initializing secure session...</p>
          </div>
          <div className="spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 1000,
          background: toast.type === 'success' ? 'var(--success)' : toast.type === 'danger' ? 'var(--danger)' : 'var(--info)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-lg)',
          fontWeight: 600,
          animation: 'slideIn 0.3s ease',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          {toast.type === 'success' ? '✔️' : toast.type === 'danger' ? '⚠️' : 'ℹ️'} {toast.message}
        </div>
      )}

      {/* Sidebar Navigation */}
      <Navigation 
        user={user} 
        currentScreen={currentScreen} 
        onNavigate={setCurrentScreen} 
        onLogout={handleLogout}
      />

      {/* Main Container */}
      <main className="main-content">
        <header className="page-header">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px' }}>
              Sri Gowthami Educational Institutions
            </div>
            <h1 className="page-title">
              {currentScreen === 'dashboard' && 'Records Dashboard'}
              {currentScreen === 'entryForm' && (editMode ? 'Edit Disciplinary Log' : 'Create Disciplinary Log')}
              {currentScreen === 'detailView' && 'Case History Timeline'}
              {currentScreen === 'reports' && 'Analytics & Performance Reports'}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }} className="no-print">
            <div style={{ position: 'relative' }}>
              <button 
                onClick={() => setIsDropdownOpen(prev => !prev)}
                style={{
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px', 
                  background: 'var(--bg-card)', 
                  border: '2px solid var(--primary)', 
                  padding: '8px 16px', 
                  borderRadius: 'var(--radius-md)', 
                  boxShadow: 'var(--shadow-md)',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <span style={{ color: 'var(--primary)' }}>🔑 Simulator:</span> 
                <span>{user.role === 'Staff' ? 'Staff / Counsellor' : user.role === 'Admin' ? 'Administrator' : 'Management'}</span>
                <svg 
                  width="12" 
                  height="12" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2.5" 
                  viewBox="0 0 24 24"
                  style={{ 
                    transform: isDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform var(--transition-fast)',
                    marginLeft: '4px'
                  }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {isDropdownOpen && (
                <>
                  {/* Click outside overlay */}
                  <div 
                    onClick={() => setIsDropdownOpen(false)}
                    style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999 }}
                  />
                  
                  {/* Floating Menu List */}
                  <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: '200px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-lg)',
                    backdropFilter: 'var(--backdrop-blur)',
                    padding: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    zIndex: 1000,
                    animation: 'slideInDown 0.2s ease'
                  }}>
                    {[
                      { value: 'Staff', label: 'Staff / Counsellor' },
                      { value: 'Admin', label: 'Administrator' },
                      { value: 'Management', label: 'Management' }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          handleRoleChange(opt.value);
                          setIsDropdownOpen(false);
                        }}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-sm)',
                          border: 'none',
                          background: user.role === opt.value ? 'rgba(var(--primary-hsl), 0.08)' : 'transparent',
                          color: user.role === opt.value ? 'var(--primary)' : 'var(--text-primary)',
                          fontWeight: user.role === opt.value ? '700' : '500',
                          fontSize: '13px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          transition: 'all var(--transition-fast)'
                        }}
                      >
                        <span>{opt.label}</span>
                        {user.role === opt.value && (
                          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Notification Bell Icon */}
            <button 
              className="theme-toggle-btn" 
              onClick={() => setShowNotificationDrawer(true)} 
              aria-label="Notifications" 
              style={{ position: 'relative' }}
            >
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
              {notifications.length > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: 'var(--danger)',
                  color: 'white',
                  borderRadius: '50%',
                  width: '16px',
                  height: '16px',
                  fontSize: '9px',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  {notifications.length}
                </span>
              )}
            </button>

            <button className="theme-toggle-btn" onClick={toggleTheme} aria-label="Toggle Theme">
              {theme === 'light' ? (
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"></path>
                </svg>
              ) : (
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"></path>
                </svg>
              )}
            </button>
          </div>
        </header>

        {/* Dashboard Metric Summary Widget */}
        <MetricsWidget stats={stats} onSelectMetric={handleSelectMetricFilter} />

        {/* Main Screen Router */}
        {renderScreen()}
      </main>

      {/* Sliding Notification Drawer */}
      {showNotificationDrawer && (
        <div style={{
          position: 'fixed',
          top: 0,
          right: 0,
          width: '380px',
          height: '100vh',
          background: 'var(--bg-card)',
          borderLeft: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-lg)',
          backdropFilter: 'var(--backdrop-blur)',
          zIndex: 1200,
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideInRight 0.3s ease-out'
        }} className="no-print">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="20" height="20" fill="none" stroke="var(--primary)" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
              Activity & Dispatch Logs
            </h3>
            <button 
              className="btn btn-secondary" 
              style={{ padding: '4px 8px', fontSize: '12px' }} 
              onClick={() => setShowNotificationDrawer(false)}
            >
              Close
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {notifications.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic', textAlign: 'center', marginTop: '40px' }}>
                No notifications or dispatch records.
              </p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} style={{
                  padding: '12px',
                  background: n.type === 'email' ? 'rgba(6, 182, 212, 0.08)' : 'rgba(var(--primary-hsl), 0.05)',
                  borderLeft: `3px solid ${n.type === 'email' ? 'var(--info)' : 'var(--primary)'}`,
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '13px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontWeight: 'bold', fontSize: '11px', color: n.type === 'email' ? 'var(--info-text)' : 'var(--primary)' }}>
                    <span>{n.type === 'email' ? '📨 EMAIL DISPATCH' : '🔔 SYSTEM ALERT'}</span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-primary)', wordBreak: 'break-word' }}>{n.message}</div>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <button 
              className="btn btn-secondary" 
              style={{ width: '100%', marginTop: '16px' }} 
              onClick={() => setNotifications([])}
            >
              Clear Log History
            </button>
          )}
        </div>
      )}
    </div>
  );
}
