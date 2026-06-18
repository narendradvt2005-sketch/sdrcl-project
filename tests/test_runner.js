/**
 * Integration Test Runner for Student Disciplinary Record & Counselling Log (SDRCL)
 * 
 * This script runs integration tests against the backend server endpoints
 * to verify correct API responses, data validations, and business logic execution.
 */

const { spawn } = require('child_process');
const path = require('path');

const BACKEND_URL = 'http://localhost:5000';
let serverProcess = null;

// Helper to delay execution
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper for assertions
function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
  console.log(`   ✅ PASS: ${message}`);
}

async function startServer() {
  console.log('Starting backend server for integration testing...');
  
  // Set testing environment variables
  process.env.DB_TYPE = 'json';
  process.env.PORT = '5000';
  
  // Remove existing test JSON database if present
  const fs = require('fs');
  const dbFile = path.join(__dirname, '..', 'backend', 'database_json.json');
  if (fs.existsSync(dbFile)) {
    fs.unlinkSync(dbFile);
  }

  // Spawn node process running server.js
  serverProcess = spawn('node', [path.join(__dirname, '..', 'backend', 'server.js')], {
    env: process.env,
    stdio: 'inherit'
  });

  // Wait 1.5 seconds for server to spin up and bind port
  await sleep(1500);
}

function stopServer() {
  if (serverProcess) {
    console.log('Stopping test backend server...');
    serverProcess.kill();
  }
}

async function runTests() {
  try {
    console.log('\n--- STARTING INTEGRATION TESTS ---\n');

    // Retrieve JWT Auth Tokens for the pre-seeded users
    console.log('Retrieving JWT Auth Tokens...');
    
    const staffLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'staff@srigowthami.edu', password: 'password123' })
    });
    assert(staffLoginRes.status === 200, 'Staff user logged in successfully');
    const { token: staffToken } = await staffLoginRes.json();

    const adminLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@srigowthami.edu', password: 'password123' })
    });
    assert(adminLoginRes.status === 200, 'Admin user logged in successfully');
    const { token: adminToken } = await adminLoginRes.json();

    const mgmtLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'management@srigowthami.edu', password: 'password123' })
    });
    assert(mgmtLoginRes.status === 200, 'Management user logged in successfully');
    const { token: mgmtToken } = await mgmtLoginRes.json();

    // Test 1: GET /health
    console.log('\nTest 1: Health Diagnostic Route');
    const healthRes = await fetch(`${BACKEND_URL}/health`);
    assert(healthRes.status === 200, 'GET /health returns status 200');
    const healthData = await healthRes.json();
    assert(healthData.status === 'ok', 'Health status is ok');
    assert(healthData.project === 'student-disciplinary-record-&-', 'Health project identifier matches');

    // Test 2: POST Input Validation Error (Authorized but sending bad parameters)
    console.log('\nTest 2: Schema Field Validations');
    const emptyPayloadRes = await fetch(`${BACKEND_URL}/api/student_disciplinary_record_counsel`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({ student_name: 'Rajesh Kumar' }) // Missing fields
    });
    assert(emptyPayloadRes.status === 400, 'POST with missing fields returns 400 Bad Request');
    const emptyPayloadData = await emptyPayloadRes.json();
    assert(emptyPayloadData.success === false, 'Error response success indicator is false');

    // Test 3: Log First Disciplinary Incident
    console.log('\nTest 3: Log First Incident (Low Severity)');
    const inc1Res = await fetch(`${BACKEND_URL}/api/student_disciplinary_record_counsel`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({
        student_name: 'Rajesh Kumar',
        student_id: 'SGI2026042',
        campus: 'Hyderabad',
        misconduct_incidents: 'Disrupted classroom lecture.',
        severity: 'Low',
        incident_date: '2026-06-02'
      })
    });
    assert(inc1Res.status === 201, 'POST /api/student_disciplinary_record_counsel returns 201 Created');
    const inc1Data = await inc1Res.json();
    const firstRecordId = inc1Data.record.id;
    assert(inc1Data.record.status === 'Active', 'First incident status defaults to Active');
    assert(inc1Data.record.severity === 'Low', 'First incident severity is Low');

    // Test 4: Log Second Disciplinary Incident for same student
    console.log('\nTest 4: Log Second Incident (Medium Severity)');
    const inc2Res = await fetch(`${BACKEND_URL}/api/student_disciplinary_record_counsel`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({
        student_name: 'Rajesh Kumar',
        student_id: 'SGI2026042',
        campus: 'Hyderabad',
        misconduct_incidents: 'Late arrival to academic seminar.',
        severity: 'Medium',
        incident_date: '2026-06-10'
      })
    });
    assert(inc2Res.status === 201, 'POST second record returns 201 Created');
    const inc2Data = await inc2Res.json();
    assert(inc2Data.record.severity === 'Medium', 'Second incident severity is Medium');

    // Test 5: Log Third Disciplinary Incident -> Enforce Repeat Offender Escalation
    console.log('\nTest 5: Repeat Offender Automatic Escalation Check (Business Rule 1)');
    const inc3Res = await fetch(`${BACKEND_URL}/api/student_disciplinary_record_counsel`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({
        student_name: 'Rajesh Kumar',
        student_id: 'SGI2026042',
        campus: 'Hyderabad',
        misconduct_incidents: 'Failed to submit assignments.',
        severity: 'Low', // Request Low severity
        incident_date: '2026-06-15'
      })
    });
    assert(inc3Res.status === 201, 'POST third record returns 201 Created');
    const inc3Data = await inc3Res.json();
    const thirdRecordId = inc3Data.record.id;
    assert(inc3Data.record.severity === 'High', 'Severity automatically escalated to High');
    assert(inc3Data.record.misconduct_incidents.includes('(AUTOMATIC ESCALATION - Repeat Offender)'), 'Misconduct description contains escalation notice tag');

    // Test 6: Enforce Status Transition Constraints (Business Rule 3: Parent Meeting for High Severity)
    console.log('\nTest 6: High Severity Status Constraint (Business Rule 3)');
    const failTransitionRes = await fetch(`${BACKEND_URL}/api/student_disciplinary_record_counsel/${thirdRecordId}/status`, {
      method: 'PATCH',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        status: 'Completed',
        comments: 'Resolving case.'
      })
    });
    // Should fail with 400 because parent_meetings notes are empty on this High severity incident!
    assert(failTransitionRes.status === 400, 'Transitioning High severity incident to Completed without parent meetings returns 400 Bad Request');
    const failTransitionData = await failTransitionRes.json();
    assert(failTransitionData.message.includes('parent meeting'), 'Error details explain parent meeting restriction');

    // Test 7: Enforce Status Transition Action Plan Length Constraint (Business Rule 5: 15 chars action plan)
    console.log('\nTest 7: Action Plan Validation Constraint (Business Rule 5)');
    const failPlanRes = await fetch(`${BACKEND_URL}/api/student_disciplinary_record_counsel/${thirdRecordId}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        student_name: 'Rajesh Kumar',
        student_id: 'SGI2026042',
        campus: 'Hyderabad',
        misconduct_incidents: 'Failed to submit assignments. (AUTOMATIC ESCALATION - Repeat Offender)',
        severity: 'High',
        counselling_sessions: 'Conducted counselling session.',
        parent_meetings: 'Met with father Rajesh Sr. on June 16.',
        improvement_action_plans: 'Short plan', // Less than 15 characters
        status: 'Completed'
      })
    });
    assert(failPlanRes.status === 400, 'Transitioning to Completed with short action plan returns 400 Bad Request');

    // Test 8: Edit Record successfully satisfying all constraints
    console.log('\nTest 8: Successful Record Resolution with Constraints Met');
    const successUpdateRes = await fetch(`${BACKEND_URL}/api/student_disciplinary_record_counsel/${thirdRecordId}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        student_name: 'Rajesh Kumar',
        student_id: 'SGI2026042',
        campus: 'Hyderabad',
        misconduct_incidents: 'Failed to submit assignments. (AUTOMATIC ESCALATION - Repeat Offender)',
        severity: 'High',
        counselling_sessions: 'Conducted session to address backlog of tasks.',
        parent_meetings: 'Met with father Rajesh Sr. on June 16, parent agreed to monitor study hours at home.',
        improvement_action_plans: 'Student will submit 2 late assignments by June 20, and teachers will check progress weekly.',
        status: 'Completed'
      })
    });
    assert(successUpdateRes.status === 200, 'PUT record returns 200 OK after satisfying parent meeting and action plan constraints');
    const successUpdateData = await successUpdateRes.json();
    assert(successUpdateData.record.status === 'Completed', 'Record successfully transitioned status to Completed');

    // Test 9: GET Record detail with timeline logs (Business Rule 4: Change Traceability)
    console.log('\nTest 9: Case History and Audit Timeline Retrieval (Business Rule 4)');
    const detailRes = await fetch(`${BACKEND_URL}/api/student_disciplinary_record_counsel/${thirdRecordId}/detail`, {
      headers: { 'Authorization': `Bearer ${staffToken}` }
    });
    assert(detailRes.status === 200, 'GET detail timeline returns 200 OK');
    const detailData = await detailRes.json();
    assert(detailData.auditLogs.length >= 2, 'Audit logs have recorded multiple actions');
    assert(detailData.auditLogs[0].action === 'CREATE', 'First action recorded is CREATE');
    assert(detailData.auditLogs[1].action === 'UPDATE_STATUS', 'Second action recorded is UPDATE_STATUS');

    // Test 10: GET Dashboard Statistics & Reports Summary counts
    console.log('\nTest 10: Verify Aggregated Analytics and Dashboard Stats');
    const dashboardRes = await fetch(`${BACKEND_URL}/api/dashboard/summary`, {
      headers: { 'Authorization': `Bearer ${staffToken}` }
    });
    const dashboardStats = await dashboardRes.json();
    assert(dashboardStats.totalRecords === 3, 'Dashboard stats report exactly 3 total cases logged');
    assert(dashboardStats.completedCases === 1, 'Dashboard stats report exactly 1 completed case resolved');

    const reportsRes = await fetch(`${BACKEND_URL}/api/reports/summary`, {
      headers: { 'Authorization': `Bearer ${mgmtToken}` }
    });
    const reportsSummary = await reportsRes.json();
    assert(reportsSummary.severityCounts.High === 1, 'Report summary counts exactly 1 High severity incident');
    assert(reportsSummary.severityCounts.Low === 1, 'Report summary counts exactly 1 Low severity incident');

    // Test 11: Route Access Protection & RBAC (Authorization Enforcements)
    console.log('\nTest 11: Route Access Protection & RBAC Enforcements');
    
    // 11a. Query reports with Staff token (should fail with 403)
    const failReportsRes = await fetch(`${BACKEND_URL}/api/reports/summary`, {
      headers: { 'Authorization': `Bearer ${staffToken}` }
    });
    assert(failReportsRes.status === 403, 'Querying reports with Staff role returns 403 Forbidden');

    // 11b. Query audit logs with Management token (should fail with 403)
    const failLogsRes = await fetch(`${BACKEND_URL}/api/audit_logs`, {
      headers: { 'Authorization': `Bearer ${mgmtToken}` }
    });
    assert(failLogsRes.status === 403, 'Querying audit logs with Management role returns 403 Forbidden');

    // 11c. Query dashboard without token (should fail with 401)
    const failNoTokenRes = await fetch(`${BACKEND_URL}/api/dashboard/summary`);
    assert(failNoTokenRes.status === 401, 'Querying endpoints without token returns 401 Unauthorized');

    console.log('\n==================================');
    console.log('🎉 ALL INTEGRATION TESTS PASSED!');
    console.log('==================================\n');

  } catch (error) {
    console.error('\n❌ TEST RUNNER FAILED WITH ERROR:', error.message);
    process.exitCode = 1;
  }
}

// Main execution wrapper
async function main() {
  try {
    await startServer();
    await runTests();
  } catch (err) {
    console.error('Fatal test execution error:', err);
  } finally {
    stopServer();
    console.log('Testing suite complete.');
  }
}

main();
