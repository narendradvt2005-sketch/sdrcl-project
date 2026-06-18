const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load environment variables (fallback to JSON mode)
const DB_TYPE = process.env.DB_TYPE || 'json'; // 'json', 'postgres', 'mysql'
const JSON_FILE_PATH = path.join(__dirname, 'database_json.json');

// Drivers
let pgPool = null;
let mysqlConnection = null;

// JSON Helper Functions
function readJsonDB() {
  if (!fs.existsSync(JSON_FILE_PATH)) {
    const initialData = { records: [], audit_logs: [] };
    fs.writeFileSync(JSON_FILE_PATH, JSON.stringify(initialData, null, 2), 'utf8');
    return initialData;
  }
  try {
    const data = fs.readFileSync(JSON_FILE_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading JSON DB, resetting:', err);
    return { records: [], audit_logs: [] };
  }
}

function writeJsonDB(data) {
  fs.writeFileSync(JSON_FILE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// Database Connection Initialization
async function init() {
  console.log(`Initializing database adapter for type: ${DB_TYPE}`);

  if (DB_TYPE === 'postgres') {
    const { Pool } = require('pg');
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false
    });

    // Create tables if they don't exist
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS student_disciplinary_record_counsel (
        id VARCHAR(36) PRIMARY KEY,
        student_name VARCHAR(100) NOT NULL,
        student_id VARCHAR(20) NOT NULL,
        campus VARCHAR(50) NOT NULL,
        misconduct_incidents TEXT NOT NULL,
        severity VARCHAR(10) NOT NULL,
        counselling_sessions TEXT NULL,
        parent_meetings TEXT NULL,
        improvement_action_plans TEXT NULL,
        status VARCHAR(30) NOT NULL,
        incident_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(36) PRIMARY KEY,
        record_id VARCHAR(36) NOT NULL,
        student_name VARCHAR(100) NOT NULL,
        action VARCHAR(50) NOT NULL,
        old_status VARCHAR(30) NULL,
        new_status VARCHAR(30) NOT NULL,
        changed_by VARCHAR(100) NOT NULL,
        comments TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('PostgreSQL Tables verified/created.');

  } else if (DB_TYPE === 'mysql') {
    const mysql = require('mysql2/promise');
    const dbUrl = new URL(process.env.DATABASE_URL || 'mysql://root@localhost:3306/sdrcl');
    
    mysqlConnection = await mysql.createConnection({
      host: dbUrl.hostname,
      port: dbUrl.port || 3306,
      user: dbUrl.username,
      password: dbUrl.password,
      database: dbUrl.pathname.replace('/', ''),
      multipleStatements: true
    });

    await mysqlConnection.query(`
      CREATE TABLE IF NOT EXISTS student_disciplinary_record_counsel (
        id VARCHAR(36) PRIMARY KEY,
        student_name VARCHAR(100) NOT NULL,
        student_id VARCHAR(20) NOT NULL,
        campus VARCHAR(50) NOT NULL,
        misconduct_incidents TEXT NOT NULL,
        severity VARCHAR(10) NOT NULL,
        counselling_sessions TEXT NULL,
        parent_meetings TEXT NULL,
        improvement_action_plans TEXT NULL,
        status VARCHAR(30) NOT NULL,
        incident_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );
    `);
    await mysqlConnection.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(36) PRIMARY KEY,
        record_id VARCHAR(36) NOT NULL,
        student_name VARCHAR(100) NOT NULL,
        action VARCHAR(50) NOT NULL,
        old_status VARCHAR(30) NULL,
        new_status VARCHAR(30) NOT NULL,
        changed_by VARCHAR(100) NOT NULL,
        comments TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('MySQL Tables verified/created.');
  } else {
    // JSON Mode
    readJsonDB();
    console.log(`JSON Database file created/read at ${JSON_FILE_PATH}`);
  }
}

// Counts student's active or counselling incidents to check for repeat offenders
async function getStudentIncidentCount(studentId) {
  if (DB_TYPE === 'postgres') {
    const result = await pgPool.query(
      `SELECT COUNT(*) FROM student_disciplinary_record_counsel 
       WHERE student_id = $1 AND status IN ('Active', 'Under Counselling', 'Parent Meeting Scheduled')`,
      [studentId]
    );
    return parseInt(result.rows[0].count);
  } else if (DB_TYPE === 'mysql') {
    const [rows] = await mysqlConnection.query(
      `SELECT COUNT(*) as count FROM student_disciplinary_record_counsel 
       WHERE student_id = ? AND status IN ('Active', 'Under Counselling', 'Parent Meeting Scheduled')`,
      [studentId]
    );
    return parseInt(rows[0].count);
  } else {
    const db = readJsonDB();
    return db.records.filter(
      r => r.student_id === studentId && ['Active', 'Under Counselling', 'Parent Meeting Scheduled'].includes(r.status)
    ).length;
  }
}

// Get records with filters and sorting
async function getRecords({ status, search, campus, severity, page = 1, limit = 20 }) {
  const offset = (page - 1) * limit;

  if (DB_TYPE === 'postgres') {
    let query = 'SELECT * FROM student_disciplinary_record_counsel';
    let countQuery = 'SELECT COUNT(*) FROM student_disciplinary_record_counsel';
    const params = [];
    const conditions = [];

    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (campus && campus !== 'All') {
      params.push(campus);
      conditions.push(`campus = $${params.length}`);
    }

    if (severity && severity !== 'All') {
      params.push(severity);
      conditions.push(`severity = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(student_name ILIKE $${params.length} OR student_id ILIKE $${params.length} OR misconduct_incidents ILIKE $${params.length})`);
    }

    if (conditions.length > 0) {
      const whereClause = ' WHERE ' + conditions.join(' AND ');
      query += whereClause;
      countQuery += whereClause;
    }

    query += ' ORDER BY created_at DESC';

    // Add Pagination
    params.push(limit);
    query += ` LIMIT $${params.length}`;
    params.push(offset);
    query += ` OFFSET $${params.length}`;

    const totalRes = await pgPool.query(countQuery, params.slice(0, conditions.length));
    const recordsRes = await pgPool.query(query, params);

    return {
      records: recordsRes.rows,
      total: parseInt(totalRes.rows[0].count)
    };

  } else if (DB_TYPE === 'mysql') {
    let query = 'SELECT * FROM student_disciplinary_record_counsel';
    let countQuery = 'SELECT COUNT(*) as count FROM student_disciplinary_record_counsel';
    const params = [];
    const conditions = [];

    if (status && status !== 'All') {
      conditions.push('status = ?');
      params.push(status);
    }

    if (campus && campus !== 'All') {
      conditions.push('campus = ?');
      params.push(campus);
    }

    if (severity && severity !== 'All') {
      conditions.push('severity = ?');
      params.push(severity);
    }

    if (search) {
      conditions.push('(student_name LIKE ? OR student_id LIKE ? OR misconduct_incidents LIKE ?)');
      const likeStr = `%${search}%`;
      params.push(likeStr, likeStr, likeStr);
    }

    if (conditions.length > 0) {
      const whereClause = ' WHERE ' + conditions.join(' AND ');
      query += whereClause;
      countQuery += whereClause;
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    const queryParams = [...params, parseInt(limit), parseInt(offset)];

    const [totalRows] = await mysqlConnection.query(countQuery, params);
    const [rows] = await mysqlConnection.query(query, queryParams);

    return {
      records: rows,
      total: totalRows[0].count
    };

  } else {
    // JSON Database
    const db = readJsonDB();
    let filtered = [...db.records];

    if (status && status !== 'All') {
      filtered = filtered.filter(r => r.status === status);
    }

    if (campus && campus !== 'All') {
      filtered = filtered.filter(r => r.campus === campus);
    }

    if (severity && severity !== 'All') {
      filtered = filtered.filter(r => r.severity === severity);
    }

    if (search) {
      const lowerSearch = search.toLowerCase();
      filtered = filtered.filter(r => 
        (r.student_name || '').toLowerCase().includes(lowerSearch) ||
        (r.student_id || '').toLowerCase().includes(lowerSearch) ||
        (r.misconduct_incidents || '').toLowerCase().includes(lowerSearch)
      );
    }

    // Sort by created_at DESC
    filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    return {
      records: paginated,
      total
    };
  }
}

// Get single record
async function getRecordById(id) {
  if (DB_TYPE === 'postgres') {
    const result = await pgPool.query('SELECT * FROM student_disciplinary_record_counsel WHERE id = $1', [id]);
    return result.rows[0] || null;
  } else if (DB_TYPE === 'mysql') {
    const [rows] = await mysqlConnection.query('SELECT * FROM student_disciplinary_record_counsel WHERE id = ?', [id]);
    return rows[0] || null;
  } else {
    const db = readJsonDB();
    return db.records.find(r => r.id === id) || null;
  }
}

// Create new record
async function createRecord(data) {
  const newRecord = {
    id: crypto.randomUUID(),
    student_name: data.student_name,
    student_id: data.student_id,
    campus: data.campus,
    misconduct_incidents: data.misconduct_incidents,
    severity: data.severity,
    counselling_sessions: data.counselling_sessions || '',
    parent_meetings: data.parent_meetings || '',
    improvement_action_plans: data.improvement_action_plans || '',
    status: data.status || 'Active',
    incident_date: data.incident_date,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  if (DB_TYPE === 'postgres') {
    await pgPool.query(
      `INSERT INTO student_disciplinary_record_counsel (
        id, student_name, student_id, campus, misconduct_incidents, severity, 
        counselling_sessions, parent_meetings, improvement_action_plans, status, incident_date, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        newRecord.id, newRecord.student_name, newRecord.student_id, newRecord.campus,
        newRecord.misconduct_incidents, newRecord.severity, newRecord.counselling_sessions,
        newRecord.parent_meetings, newRecord.improvement_action_plans, newRecord.status,
        newRecord.incident_date, newRecord.created_at, newRecord.updated_at
      ]
    );
    return newRecord;

  } else if (DB_TYPE === 'mysql') {
    await mysqlConnection.query(
      `INSERT INTO student_disciplinary_record_counsel (
        id, student_name, student_id, campus, misconduct_incidents, severity, 
        counselling_sessions, parent_meetings, improvement_action_plans, status, incident_date, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newRecord.id, newRecord.student_name, newRecord.student_id, newRecord.campus,
        newRecord.misconduct_incidents, newRecord.severity, newRecord.counselling_sessions,
        newRecord.parent_meetings, newRecord.improvement_action_plans, newRecord.status,
        newRecord.incident_date, newRecord.created_at.slice(0, 19).replace('T', ' '), newRecord.updated_at.slice(0, 19).replace('T', ' ')
      ]
    );
    return newRecord;

  } else {
    // JSON DB
    const db = readJsonDB();
    db.records.push(newRecord);
    writeJsonDB(db);
    return newRecord;
  }
}

// Update existing record
async function updateRecord(id, data) {
  const updated_at = new Date().toISOString();

  if (DB_TYPE === 'postgres') {
    await pgPool.query(
      `UPDATE student_disciplinary_record_counsel SET
        student_name = $1, student_id = $2, campus = $3, misconduct_incidents = $4, severity = $5,
        counselling_sessions = $6, parent_meetings = $7, improvement_action_plans = $8, status = $9,
        incident_date = $10, updated_at = $11
      WHERE id = $12`,
      [
        data.student_name, data.student_id, data.campus, data.misconduct_incidents, data.severity,
        data.counselling_sessions, data.parent_meetings, data.improvement_action_plans, data.status,
        data.incident_date, updated_at, id
      ]
    );
    return getRecordById(id);

  } else if (DB_TYPE === 'mysql') {
    await mysqlConnection.query(
      `UPDATE student_disciplinary_record_counsel SET
        student_name = ?, student_id = ?, campus = ?, misconduct_incidents = ?, severity = ?,
        counselling_sessions = ?, parent_meetings = ?, improvement_action_plans = ?, status = ?,
        incident_date = ?, updated_at = ?
      WHERE id = ?`,
      [
        data.student_name, data.student_id, data.campus, data.misconduct_incidents, data.severity,
        data.counselling_sessions, data.parent_meetings, data.improvement_action_plans, data.status,
        data.incident_date, updated_at.slice(0, 19).replace('T', ' '), id
      ]
    );
    return getRecordById(id);

  } else {
    // JSON DB
    const db = readJsonDB();
    const index = db.records.findIndex(r => r.id === id);
    if (index !== -1) {
      db.records[index] = {
        ...db.records[index],
        ...data,
        updated_at
      };
      writeJsonDB(db);
      return db.records[index];
    }
    return null;
  }
}

// Create audit log
async function createAuditLog(data) {
  const newLog = {
    id: crypto.randomUUID(),
    record_id: data.record_id,
    student_name: data.student_name,
    action: data.action,
    old_status: data.old_status || null,
    new_status: data.new_status,
    changed_by: data.changed_by,
    comments: data.comments || '',
    created_at: new Date().toISOString()
  };

  if (DB_TYPE === 'postgres') {
    await pgPool.query(
      `INSERT INTO audit_logs (id, record_id, student_name, action, old_status, new_status, changed_by, comments, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        newLog.id, newLog.record_id, newLog.student_name, newLog.action,
        newLog.old_status, newLog.new_status, newLog.changed_by, newLog.comments, newLog.created_at
      ]
    );
    return newLog;

  } else if (DB_TYPE === 'mysql') {
    await mysqlConnection.query(
      `INSERT INTO audit_logs (id, record_id, student_name, action, old_status, new_status, changed_by, comments, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newLog.id, newLog.record_id, newLog.student_name, newLog.action,
        newLog.old_status, newLog.new_status, newLog.changed_by, newLog.comments, newLog.created_at.slice(0, 19).replace('T', ' ')
      ]
    );
    return newLog;

  } else {
    const db = readJsonDB();
    db.audit_logs.push(newLog);
    writeJsonDB(db);
    return newLog;
  }
}

// Get all audit logs
async function getAuditLogs() {
  if (DB_TYPE === 'postgres') {
    const res = await pgPool.query('SELECT * FROM audit_logs ORDER BY created_at DESC');
    return res.rows;
  } else if (DB_TYPE === 'mysql') {
    const [rows] = await mysqlConnection.query('SELECT * FROM audit_logs ORDER BY created_at DESC');
    return rows;
  } else {
    const db = readJsonDB();
    const sorted = [...db.audit_logs];
    sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return sorted;
  }
}

// Get audit logs for record
async function getAuditLogsForRecord(recordId) {
  if (DB_TYPE === 'postgres') {
    const res = await pgPool.query('SELECT * FROM audit_logs WHERE record_id = $1 ORDER BY created_at ASC', [recordId]);
    return res.rows;
  } else if (DB_TYPE === 'mysql') {
    const [rows] = await mysqlConnection.query('SELECT * FROM audit_logs WHERE record_id = ? ORDER BY created_at ASC', [recordId]);
    return rows;
  } else {
    const db = readJsonDB();
    return db.audit_logs
      .filter(l => l.record_id === recordId)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  }
}

// Get reports summary analytics
async function getReportsSummary() {
  let records = [];

  if (DB_TYPE === 'postgres') {
    const res = await pgPool.query('SELECT * FROM student_disciplinary_record_counsel');
    records = res.rows;
  } else if (DB_TYPE === 'mysql') {
    const [rows] = await mysqlConnection.query('SELECT * FROM student_disciplinary_record_counsel');
    records = rows;
  } else {
    const db = readJsonDB();
    records = db.records;
  }

  const statusCounts = { Active: 0, 'Under Counselling': 0, 'Parent Meeting Scheduled': 0, Completed: 0, Archived: 0 };
  const severityCounts = { Low: 0, Medium: 0, High: 0 };
  const campusCounts = {};
  const trendMap = {};

  records.forEach(r => {
    // Status counts
    if (statusCounts[r.status] !== undefined) statusCounts[r.status]++;
    // Severity counts
    if (severityCounts[r.severity] !== undefined) severityCounts[r.severity]++;
    // Campus counts
    campusCounts[r.campus] = (campusCounts[r.campus] || 0) + 1;
    
    // Incident Trend (by date)
    const dateStr = new Date(r.incident_date || r.created_at).toISOString().split('T')[0];
    trendMap[dateStr] = (trendMap[dateStr] || 0) + 1;
  });

  // Sort trend by date
  const trend = Object.keys(trendMap)
    .sort()
    .map(date => ({ date, count: trendMap[date] }));

  return {
    statusCounts,
    severityCounts,
    campusCounts,
    trend
  };
}

// Get dashboard summary stats
async function getDashboardSummary() {
  let records = [];

  if (DB_TYPE === 'postgres') {
    const res = await pgPool.query('SELECT * FROM student_disciplinary_record_counsel');
    records = res.rows;
  } else if (DB_TYPE === 'mysql') {
    const [rows] = await mysqlConnection.query('SELECT * FROM student_disciplinary_record_counsel');
    records = rows;
  } else {
    const db = readJsonDB();
    records = db.records;
  }

  const totalRecords = records.length;
  const activeCases = records.filter(r => ['Active', 'Under Counselling', 'Parent Meeting Scheduled'].includes(r.status)).length;
  const completedCases = records.filter(r => r.status === 'Completed').length;

  // Calculate overdue cases (Active for more than 7 days)
  const now = new Date();
  const overdueCases = records.filter(r => {
    if (r.status !== 'Active') return false;
    const incidentTime = new Date(r.incident_date);
    const diffDays = (now - incidentTime) / (1000 * 60 * 60 * 24);
    return diffDays > 7;
  }).length;

  return {
    totalRecords,
    activeCases,
    completedCases,
    overdueCases
  };
}

module.exports = {
  init,
  getRecords,
  getRecordById,
  createRecord,
  updateRecord,
  createAuditLog,
  getAuditLogs,
  getAuditLogsForRecord,
  getReportsSummary,
  getDashboardSummary,
  getStudentIncidentCount
};
