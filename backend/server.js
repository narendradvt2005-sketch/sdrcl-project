const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
require('dotenv').config();
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors());
// Parse JSON payloads
app.use(express.json());

// Global Request Logger Middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Authentication and Authorization Security System
const JWT_SECRET = process.env.JWT_SECRET || 'sdrcl_super_secret_key_2026';

const USERS = [
  {
    email: 'staff@srigowthami.edu',
    role: 'Staff',
    passwordSalt: 'staff_salt_2026',
    passwordHash: crypto.pbkdf2Sync('password123', 'staff_salt_2026', 1000, 64, 'sha512').toString('hex')
  },
  {
    email: 'admin@srigowthami.edu',
    role: 'Admin',
    passwordSalt: 'admin_salt_2026',
    passwordHash: crypto.pbkdf2Sync('password123', 'admin_salt_2026', 1000, 64, 'sha512').toString('hex')
  },
  {
    email: 'management@srigowthami.edu',
    role: 'Management',
    passwordSalt: 'mgmt_salt_2026',
    passwordHash: crypto.pbkdf2Sync('password123', 'mgmt_salt_2026', 1000, 64, 'sha512').toString('hex')
  }
];

function verifyPassword(user, plainPassword) {
  const hash = crypto.pbkdf2Sync(plainPassword, user.passwordSalt, 1000, 64, 'sha512').toString('hex');
  return crypto.timingSafeEqual(Buffer.from(user.passwordHash, 'hex'), Buffer.from(hash, 'hex'));
}

function signJWT(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const base64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET)
    .update(`${base64Header}.${base64Payload}`)
    .digest('base64url');
  return `${base64Header}.${base64Payload}.${signature}`;
}

function verifyJWT(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [base64Header, base64Payload, signature] = parts;
    const expectedSignature = crypto.createHmac('sha256', JWT_SECRET)
      .update(`${base64Header}.${base64Payload}`)
      .digest('base64url');
    
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    
    const payload = JSON.parse(Buffer.from(base64Payload, 'base64url').toString('utf8'));
    return payload;
  } catch (err) {
    return null;
  }
}

// Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication token required', code: 401 });
  }

  const user = verifyJWT(token);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token', code: 401 });
  }

  req.user = user;
  next();
}

// RBAC Authorization Middleware
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied: insufficient permissions', code: 403 });
    }
    next();
  };
}

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required', code: 400 });
  }

  const user = USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user || !verifyPassword(user, password)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password', code: 401 });
  }

  const token = signJWT({ email: user.email, role: user.role });
  res.status(200).json({
    success: true,
    token,
    user: {
      email: user.email,
      role: user.role
    }
  });
});

// GET /api/auth/me
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user
  });
});

// GET /health
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    project: 'student-disciplinary-record-&-'
  });
});

// GET /api/student_disciplinary_record_counsel (Paginated, Searchable, Filterable list)
app.get('/api/student_disciplinary_record_counsel', authenticateToken, async (req, res) => {
  try {
    const status = req.query.status || 'All';
    const search = req.query.search || '';
    const campus = req.query.campus || 'All';
    const severity = req.query.severity || 'All';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const result = await db.getRecords({ status, search, campus, severity, page, limit });

    res.status(200).json({
      success: true,
      records: result.records,
      pagination: {
        total: result.total,
        page,
        totalPages: Math.ceil(result.total / limit) || 1,
        limit
      }
    });
  } catch (error) {
    console.error('Error fetching records:', error);
    res.status(500).json({ success: false, message: 'Server error fetching records', code: 500 });
  }
});

// GET /api/dashboard/summary (Dashboard widgets counts)
app.get('/api/dashboard/summary', authenticateToken, async (req, res) => {
  try {
    const summary = await db.getDashboardSummary();
    res.status(200).json(summary);
  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    res.status(500).json({ success: false, message: 'Server error fetching dashboard summary', code: 500 });
  }
});

// GET /api/reports/summary (Aggregate reporting charts counts)
app.get('/api/reports/summary', authenticateToken, requireRole(['Admin', 'Management']), async (req, res) => {
  try {
    const reportData = await db.getReportsSummary();
    res.status(200).json(reportData);
  } catch (error) {
    console.error('Error fetching report summary:', error);
    res.status(500).json({ success: false, message: 'Server error fetching report summary', code: 500 });
  }
});

// GET /api/audit_logs (Get all system audit logs)
app.get('/api/audit_logs', authenticateToken, requireRole(['Admin']), async (req, res) => {
  try {
    const logs = await db.getAuditLogs();
    res.status(200).json(logs);
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({ success: false, message: 'Server error fetching audit logs', code: 500 });
  }
});

// POST /api/audit_logs (Create an audit log manually)
app.post('/api/audit_logs', authenticateToken, requireRole(['Admin']), async (req, res) => {
  try {
    const { record_id, student_name, action, old_status, new_status, changed_by, comments } = req.body;
    
    if (!record_id || !student_name || !action || !new_status || !changed_by) {
      return res.status(400).json({ success: false, message: 'Missing required audit parameters', code: 400 });
    }

    const log = await db.createAuditLog({
      record_id, student_name, action, old_status, new_status, changed_by, comments
    });

    res.status(201).json({ success: true, log });
  } catch (error) {
    console.error('Error creating audit log:', error);
    res.status(500).json({ success: false, message: 'Server error creating audit log', code: 500 });
  }
});

// GET /api/student_disciplinary_record_counsel/:id (Single record)
app.get('/api/student_disciplinary_record_counsel/:id', authenticateToken, async (req, res) => {
  try {
    const record = await db.getRecordById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found', code: 404 });
    }
    res.status(200).json(record);
  } catch (error) {
    console.error('Error fetching record by ID:', error);
    res.status(500).json({ success: false, message: 'Server error fetching record details', code: 500 });
  }
});

// GET /api/student_disciplinary_record_counsel/:id/detail (Record joined with its audit timeline logs)
app.get('/api/student_disciplinary_record_counsel/:id/detail', authenticateToken, async (req, res) => {
  try {
    const record = await db.getRecordById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found', code: 404 });
    }
    const auditLogs = await db.getAuditLogsForRecord(req.params.id);
    res.status(200).json({
      record,
      auditLogs
    });
  } catch (error) {
    console.error('Error fetching record details with timeline:', error);
    res.status(500).json({ success: false, message: 'Server error fetching record details timeline', code: 500 });
  }
});

// POST /api/student_disciplinary_record_counsel (Create new record + Business Rule 1 Escalation)
app.post('/api/student_disciplinary_record_counsel', authenticateToken, requireRole(['Staff', 'Admin']), async (req, res) => {
  try {
    const { student_name, student_id, campus, misconduct_incidents, severity, incident_date } = req.body;

    // Field Validations
    if (!student_name || !student_id || !campus || !misconduct_incidents || !severity || !incident_date) {
      return res.status(400).json({ success: false, message: 'All fields are required', code: 400 });
    }

    // Business Rule 1: Repeat offender automatic escalation
    let finalSeverity = severity;
    let finalIncidents = misconduct_incidents;

    const previousCount = await db.getStudentIncidentCount(student_id);
    if (previousCount >= 2) {
      finalSeverity = 'High';
      if (!misconduct_incidents.includes('(AUTOMATIC ESCALATION - Repeat Offender)')) {
        finalIncidents = `${misconduct_incidents} (AUTOMATIC ESCALATION - Repeat Offender)`;
      }
    }

    const createdRecord = await db.createRecord({
      student_name,
      student_id,
      campus,
      misconduct_incidents: finalIncidents,
      severity: finalSeverity,
      incident_date,
      status: 'Active'
    });

    // Write Audit Log
    await db.createAuditLog({
      record_id: createdRecord.id,
      student_name: createdRecord.student_name,
      action: 'CREATE',
      old_status: null,
      new_status: 'Active',
      changed_by: req.user.email,
      comments: previousCount >= 2 
        ? `Incident logged. Repeat offender automatic escalation to High severity (Student has ${previousCount} active/counselling records).`
        : 'New disciplinary incident logged.'
    });

    res.status(201).json({
      success: true,
      record: createdRecord
    });
  } catch (error) {
    console.error('Error creating record:', error);
    res.status(500).json({ success: false, message: 'Server error creating record', code: 500 });
  }
});

// PUT /api/student_disciplinary_record_counsel/:id (Full edit + Business Rules 3 and 5 check)
app.put('/api/student_disciplinary_record_counsel/:id', authenticateToken, requireRole(['Staff', 'Admin']), async (req, res) => {
  try {
    const recordId = req.params.id;
    const existing = await db.getRecordById(recordId);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Record not found', code: 404 });
    }

    const {
      student_name, student_id, campus, misconduct_incidents, severity,
      counselling_sessions, parent_meetings, improvement_action_plans, status
    } = req.body;

    // Validation
    if (!student_name || !student_id || !campus || !misconduct_incidents || !severity || !status) {
      return res.status(400).json({ success: false, message: 'Required fields are missing', code: 400 });
    }

    // Business Rule 3: High severity parent meeting constraint
    if (severity === 'High' && (status === 'Completed' || status === 'Archived')) {
      const hasParentMeeting = parent_meetings && parent_meetings.trim().length > 5;
      if (!hasParentMeeting) {
        return res.status(400).json({
          success: false,
          message: 'High severity records cannot be completed or archived without parent meeting details recorded.',
          code: 400
        });
      }
    }

    // Business Rule 5: Action plan description validation
    if (status === 'Completed') {
      if (!improvement_action_plans || improvement_action_plans.trim().length < 15) {
        return res.status(400).json({
          success: false,
          message: 'An improvement action plan (minimum 15 characters) is required to mark this incident as Completed.',
          code: 400
        });
      }
    }

    const updated = await db.updateRecord(recordId, {
      student_name, student_id, campus, misconduct_incidents, severity,
      counselling_sessions, parent_meetings, improvement_action_plans, status,
      incident_date: req.body.incident_date || existing.incident_date
    });    // Write Audit Log if any changes occurred
    const statusChanged = existing.status !== status;
    
    // Build detailed granular audit trail logs (All requested features: Detailed field-level audit trails)
    const auditCommentsList = [];
    if (existing.status !== status) auditCommentsList.push(`Status changed from '${existing.status}' to '${status}'`);
    if (existing.severity !== severity) auditCommentsList.push(`Severity changed from '${existing.severity}' to '${severity}'`);
    if (existing.campus !== campus) auditCommentsList.push(`Campus branch changed from '${existing.campus}' to '${campus}'`);
    if ((existing.counselling_sessions || '') !== (counselling_sessions || '')) {
      const added = !existing.counselling_sessions && counselling_sessions;
      auditCommentsList.push(added ? 'Recorded counselling logs' : 'Updated counselling session logs');
    }
    if ((existing.parent_meetings || '') !== (parent_meetings || '')) {
      const added = !existing.parent_meetings && parent_meetings;
      auditCommentsList.push(added ? 'Recorded parent meeting details' : 'Updated parent meeting details');
    }
    if ((existing.improvement_action_plans || '') !== (improvement_action_plans || '')) {
      const added = !existing.improvement_action_plans && improvement_action_plans;
      auditCommentsList.push(added ? 'Created behavior action plan' : 'Updated behavior action plan');
    }
    if (existing.misconduct_incidents !== misconduct_incidents) auditCommentsList.push('Modified misconduct incident description');
    
    const commentsSummary = auditCommentsList.length > 0 
      ? auditCommentsList.join('; ') 
      : 'Record updated (no core fields changed).';

    await db.createAuditLog({
      record_id: recordId,
      student_name: updated.student_name,
      action: statusChanged ? 'UPDATE_STATUS' : 'EDIT_RECORD',
      old_status: existing.status,
      new_status: status,
      changed_by: req.user.email,
      comments: commentsSummary
    });
    res.status(200).json({
      success: true,
      record: updated
    });
  } catch (error) {
    console.error('Error updating record:', error);
    res.status(500).json({ success: false, message: 'Server error updating record', code: 500 });
  }
});

// PATCH /api/student_disciplinary_record_counsel/:id/status (Status-only change)
app.patch('/api/student_disciplinary_record_counsel/:id/status', authenticateToken, requireRole(['Staff', 'Admin']), async (req, res) => {
  try {
    const recordId = req.params.id;
    const existing = await db.getRecordById(recordId);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Record not found', code: 404 });
    }

    const { status, comments } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status field is required', code: 400 });
    }

    // Business Rule 3: High severity parent meeting constraint
    if (existing.severity === 'High' && (status === 'Completed' || status === 'Archived')) {
      const hasParentMeeting = existing.parent_meetings && existing.parent_meetings.trim().length > 5;
      if (!hasParentMeeting) {
        return res.status(400).json({
          success: false,
          message: 'High severity records cannot be completed or archived without parent meeting details recorded.',
          code: 400
        });
      }
    }

    // Business Rule 5: Action plan description validation
    if (status === 'Completed') {
      if (!existing.improvement_action_plans || existing.improvement_action_plans.trim().length < 15) {
        return res.status(400).json({
          success: false,
          message: 'An improvement action plan (minimum 15 characters) must be defined to mark this incident as Completed.',
          code: 400
        });
      }
    }

    const updated = await db.updateRecord(recordId, {
      ...existing,
      status
    });

    // Write Audit Log
    await db.createAuditLog({
      record_id: recordId,
      student_name: existing.student_name,
      action: 'UPDATE_STATUS',
      old_status: existing.status,
      new_status: status,
      changed_by: req.user.email,
      comments: comments || `Status changed from ${existing.status} to ${status}.`
    });

    res.status(200).json({
      success: true,
      record: updated
    });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ success: false, message: 'Server error updating status', code: 500 });
  }
});

const path = require('path');

// Serve static compiled assets from frontend folder in production
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Fallback all other routes to React client index.html
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/health')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// Start DB and then Server
db.init().then(() => {
  app.listen(PORT, () => {
    console.log(`SDRCL API Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database adapter:', err);
});
