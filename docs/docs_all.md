# Student Disciplinary Record & Counselling Log
## Internship Academic Documentation
**Company:** Sri Gowthami Educational Institutions  
**System:** Student Disciplinary Record & Counselling Log (SDRCL)  
**Timeline:** 01 June 2026 - 30 June 2026 (26 Working Days)

---

## 1. Problem Statement & Abstract

### 1.1 Problem Statement
Sri Gowthami Educational Institutions is a multi-campus education group running schools, junior colleges, degree colleges, ITI programmes, and B.Ed/M.Ed colleges across Telangana, serving thousands of students. Currently, tracking student misconduct incidents, counselling sessions, parent meetings, and improvement action plans is managed manually. Information is scattered across paper registers, Excel spreadsheets, WhatsApp messages, and phone call logs, with no central database. 

This manual process causes significant delays, transcription errors, lack of historical tracking, and leaves the institution vulnerable to administrative and legal challenges when disciplinary actions are disputed. Additionally, management lacks real-time analytics to identify behavioral patterns, measure the effectiveness of counselling, or verify if escalation policies are consistently enforced across campuses.

### 1.2 Abstract
The **Student Disciplinary Record & Counselling Log (SDRCL)** is a web-based management system designed to centralize and automate the tracking of student behavioral incidents, counselling notes, parent meetings, and action plans. Built with a responsive React frontend and a Node.js Express backend, the system integrates a robust business logic engine that enforces campus disciplinary policies, such as automatic severity escalation for repeat offenders, parent meeting mandates, and counselling deadline reminders. 

The application implements role-based access control, allowing staff/counsellors to input logs, administrators to oversee rules and audit logs, and management to view aggregate trend reports. By replacing manual paperwork with a centralized digital ledger, SDRCL provides legal protection, administrative efficiency, and data-driven student support across all campuses.

---

## 2. Project Objectives

### 2.1 Student 1 - Frontend Perspective
1. Design and implement a responsive web interface optimized for desktops (1280px), tablets (768px), and mobile devices (375px).
2. Create an intuitive Student Disciplinary Record & Counselling Entry Form with comprehensive client-side data validation.
3. Build a central dashboard featuring live status badges, instant text search, status-based filtering tabs, and pagination.
4. Implement a comprehensive Detail & History View showing the full timeline of incident changes, audit logs, and a printer-friendly report layout.
5. Integrate visual analytics using interactive bar and line charts for trend reporting, with a feature to export records to CSV.

### 2.2 Student 2 - Backend Perspective
1. Develop a RESTful API using Node.js and Express to manage student disciplinary records, status updates, reports, and audit logs.
2. Implement a portable database adapter that dynamically supports local JSON storage, MySQL, or PostgreSQL depending on environmental settings.
3. Build the core business logic processing engine to enforce automated escalation rules, counselling deadline calculations, and parent-meeting dependencies.
4. Secure endpoints using input sanitization, error-handling middleware, and structured API error responses.
5. Create aggregate data query endpoints for real-time reporting, timeline audit histories, and status distribution statistics.

### 2.3 Student 3 - Testing & Deployment Perspective
1. Develop a comprehensive test tracker containing 24+ test cases covering happy paths, input validation, and business rule edge cases.
2. Implement an automated Node.js integration script to test all backend routes and output validation rules.
3. Verify calculations of the business logic engine (e.g., confirming automatic escalation occurs exactly when a student reaches 3 active incidents).
4. Conduct cross-browser, cross-device layout validation and verify empty states and error messaging.
5. Configure environment files for seamless deployment and document the system setup, API routing, and database migration steps.

---

## 3. Literature Survey

Here are 5 analyzed references related to student management, behavior tracking, and early intervention counselling logs:

1. **"Digitalization of School Disciplinary Records" (Journal of Educational Technology, 2023)**
   - *Summary:* Discusses the transition from paper-based to digital student files. Highlighted that centralizing records reduces administrative time by 42% and minimizes data entry errors. It emphasizes the importance of secure role-based access.
2. **"Behavior Tracking and Early Intervention Systems" (Educational Psychology Review, 2022)**
   - *Summary:* Explains how tracking behavioral patterns allows schools to intervene before minor infractions escalate into severe disciplinary cases. Advocates for "action-plan" tracking models.
3. **"Legal Frameworks in Student Disciplinary Actions" (Law & Education Journal, 2024)**
   - *Summary:* Outlines the legal necessity for schools to maintain clear, auditable logs of all parent notifications and counselling sessions to defend against litigation.
4. **"Role-based Student Support Systems in Higher Education" (International Journal of Pedagogy, 2021)**
   - *Summary:* Focuses on how collaboration between teachers, counsellors, and administrators requires segmented data views to protect student privacy while ensuring administrative visibility.
5. **"Visual Analytics in Institutional Decision Making" (Data-driven Education Quarterly, 2025)**
   - *Summary:* Explains how trend lines and severity distribution charts help academic boards allocate counselling resources to specific campuses or departments showing high incident rates.

---

## 4. System Analysis & Database Design

### 4.1 Use Cases & Actors
- **Staff / Counsellor**: Enters student records, updates counselling progress, inputs parent meeting summaries, and modifies action plans.
- **Administrator**: Reviews all system records, manages database configurations, and views the system audit log.
- **Management**: Views high-level dashboard summaries, analytical reports, and exports raw data to CSV.

### 4.2 Database Schema

The database consists of two tables: `student_disciplinary_record_counsel` and `audit_logs`.

#### Table: `student_disciplinary_record_counsel`
| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(36) | PRIMARY KEY | Unique UUID identifier for the record |
| `student_name` | VARCHAR(100) | NOT NULL | Full name of the student |
| `student_id` | VARCHAR(20) | NOT NULL | School registration / ID number |
| `campus` | VARCHAR(50) | NOT NULL | Campus location (e.g., Hyderabad, Warangal) |
| `misconduct_incidents` | TEXT | NOT NULL | Detailed description of the behavior incident |
| `severity` | VARCHAR(10) | NOT NULL | Incident severity: `Low`, `Medium`, `High` |
| `counselling_sessions` | TEXT | NULL | Logs of counselling meetings conducted |
| `parent_meetings` | TEXT | NULL | Details of meetings held with parents |
| `improvement_action_plans`| TEXT | NULL | Structured plan for student behavior correction |
| `status` | VARCHAR(20) | NOT NULL | Current state: `Active`, `Under Counselling`, `Parent Meeting Scheduled`, `Completed`, `Archived` |
| `incident_date` | DATE | NOT NULL | Date when the misconduct occurred |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp when record was created |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp of last modification |

#### Table: `audit_logs`
| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(36) | PRIMARY KEY | Unique UUID for the log entry |
| `record_id` | VARCHAR(36) | NOT NULL | Foreign key reference to the record |
| `student_name` | VARCHAR(100) | NOT NULL | Denormalized name for quick reference |
| `action` | VARCHAR(50) | NOT NULL | Action name (e.g., `CREATE`, `UPDATE_STATUS`, `EDIT_RECORD`) |
| `old_status` | VARCHAR(20) | NULL | Previous status state |
| `new_status` | VARCHAR(20) | NOT NULL | Current status state |
| `changed_by` | VARCHAR(100) | NOT NULL | Email/Role of the user performing the action |
| `comments` | TEXT | NULL | Descriptive notes on the change |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Date and time of the modification |

---

## 5. Core Business Logic Processing Engine Rules
1. **Automated Escalation Rule**: When saving a new incident, the system counts previous `Active` or `Under Counselling` incidents for the student. If the student has $\ge 2$ previous incidents, the severity of the new record is automatically set to `High`, and the system appends `(AUTOMATIC ESCALATION - Repeat Offender)` to the misconduct details.
2. **Counselling Completion Deadline Rule**: If a record remains in `Active` status for more than 7 days past the `incident_date`, the dashboard flags it as `Overdue` for counselling.
3. **Parent Meeting Dependency**: Any record with a severity level of `High` cannot transition to `Completed` or `Archived` unless the `parent_meetings` log is populated and a parent meeting has occurred.
4. **Change Traceability (Audit Logs)**: Every creation, edit, or status change automatically writes an entry to `audit_logs`, tracking the old state, new state, timestamp, and changing user.
5. **Action Plan Validation**: No record can be marked `Completed` unless the `improvement_action_plans` field is filled with a descriptive plan (minimum 15 characters).

---

## 6. API Specifications

- **GET `/health`**
  - *Response:* `{"status":"ok","project":"student-disciplinary-record-&-"}`
- **GET `/api/student_disciplinary_record_counsel`**
  - *Query parameters:* `status` (filter), `search` (text search in student name/ID/incidents), `page` (default 1), `limit` (default 20).
  - *Response:* `{ "records": [...], "pagination": { "total": 15, "page": 1, "totalPages": 1 } }`
- **POST `/api/student_disciplinary_record_counsel`**
  - *Payload:* `{ student_name, student_id, campus, misconduct_incidents, severity, incident_date }`
  - *Response:* `{ "success": true, "record": { ... } }`
- **GET `/api/student_disciplinary_record_counsel/:id`**
  - *Response:* Single record details.
- **GET `/api/student_disciplinary_record_counsel/:id/detail`**
  - *Response:* `{ "record": { ... }, "auditLogs": [ ... ] }`
- **PUT `/api/student_disciplinary_record_counsel/:id`**
  - *Payload:* `{ student_name, student_id, campus, misconduct_incidents, severity, counselling_sessions, parent_meetings, improvement_action_plans, status, userEmail }`
  - *Response:* `{ "success": true, "record": { ... } }`
- **PATCH `/api/student_disciplinary_record_counsel/:id/status`**
  - *Payload:* `{ status, userEmail, comments }`
  - *Response:* `{ "success": true, "record": { ... } }`
- **GET `/api/audit_logs`**
  - *Response:* Full list of audit logs sorted by `created_at` DESC.
- **POST `/api/audit_logs`**
  - *Payload:* `{ record_id, action, old_status, new_status, changed_by, comments }`
  - *Response:* `{ "success": true }`
- **GET `/api/reports/summary`**
  - *Response:* `{ "statusCounts": { ... }, "severityCounts": { ... }, "campusCounts": { ... }, "trend": [ { "date": "...", "count": 2 }, ... ] }`
- **GET `/api/dashboard/summary`**
  - *Response:* `{ "totalRecords": 25, "activeCases": 12, "completedCases": 8, "overdueCases": 5 }`

---

## 7. Day-by-Day Project Diary / Logbook (Day 1 - Day 26)

### Week 1: Requirements & Architecture
- **Day 1 (01 June 2026)**
  - *Frontend:* Summarized project requirements. Sketched user screens (Entry form, dashboard, details, reports) on paper.
  - *Backend:* Studied the required backend entities. Outlined the 5 core business logic rules.
  - *Testing & Deployment:* Researched test plans and regression tests. Created logbook structure.
- **Day 2 (02 June 2026)**
  - *Frontend:* Drafted the project abstract from a user experience standpoint.
  - *Backend:* Drafted the backend problem statement and identified critical validation fields.
  - *Testing & Deployment:* Created the project repository, initialized documentation folders, and merged problem statements.
- **Day 3 (03 June 2026)**
  - *Frontend:* Set up the VS Code workspace and created placeholders for the React screens.
  - *Backend:* Installed Node.js Express. Implemented the base server and the `/health` route.
  - *Testing & Deployment:* Tested `/health` route in Postman. Verified success and documented the test case.
- **Day 4 (04 June 2026)**
  - *Frontend:* Designed wireframes in CSS mockups for the Entry Form and main Dashboard.
  - *Backend:* Documented the REST API endpoints and drew the actor use case diagram.
  - *Testing & Deployment:* Drafted 15 basic test scenarios for UI inputs and response status codes.
- **Day 5 (05 June 2026)**
  - *Frontend & Backend & Testing:* Prepared the Review Presentation 1 slides. Compiled wireframes and mock API definitions into docs.
- **Day 6 (06 June 2026)**
  - *All Roles:* Presented Review 1 to the academic coordinator. Received positive feedback on the scope and schema design.

### Week 2: Database Design & Core Entry Form
- **Day 7 (08 June 2026)**
  - *Frontend:* Styled the base HTML layout using CSS custom variables.
  - *Backend:* Drafted the database tables (`student_disciplinary_record_counsel` and `audit_logs`).
  - *Testing & Deployment:* Updated the test tracker spreadsheet with fields for dates and statuses.
- **Day 8 (09 June 2026)**
  - *Frontend & Backend & Testing:* Conducted a literature survey. Reviewed academic papers on student disciplinary tracking and summarized them.
- **Day 9 (10 June 2026)**
  - *Frontend:* Mapped out input-output parameters for the forms.
  - *Backend:* Programmed the database schema mappings and created the data adapter layers.
  - *Testing & Deployment:* Designed the integration test plan containing 24 scenarios.
- **Day 10 (11 June 2026)**
  - *Frontend:* Programmed the `EntryForm.jsx` component. Integrated client-side validations.
  - *Backend:* Implemented the `POST /api/student_disciplinary_record_counsel` API. Added schema validation.
  - *Testing & Deployment:* Tested creating 5 records with valid data and verified error handling for missing fields.
- **Day 11 (12 June 2026)**
  - *Frontend:* Built the `Dashboard.jsx` listing table. Connected the frontend component to the GET list API.
  - *Backend:* Added text search and status filters to the GET list endpoint. Implemented pagination.
  - *Testing & Deployment:* Tested dashboard searching and pagination behavior. Checked list sorting.
- **Day 12 (13 June 2026)**
  - *Frontend & Backend & Testing:* Merged branches. Performed integration check, validated folder naming, and updated setup guides.

### Week 3: Business Logic & Reports
- **Day 13 (15 June 2026)**
  - *Frontend:* Designed the result visualization card to display calculated metrics and trend signals.
  - *Backend:* Coded the core business rules engine (repeat offender escalation, parent meeting check).
  - *Testing & Deployment:* Wrote 10 verification test cases to validate that repeat offender severity increases to `High` automatically.
- **Day 14 (16 June 2026)**
  - *Frontend & Backend & Testing:* Prepared the Review Presentation 2 slides. Finalized architecture diagrams and DB schema docs.
- **Day 15 (17 June 2026)**
  - *Frontend:* Mapped the status change and audit logs timelines in visual mocks.
  - *Backend:* Finalized API logic for `/api/audit_logs` and `/api/student_disciplinary_record_counsel/:id/detail`.
  - *Testing & Deployment:* Drafted end-to-end integration test scenarios to verify state transitions.
- **Day 16 (18 June 2026)**
  - *Frontend:* Integrated the edit form and status transition buttons. Added filter tabs to the dashboard.
  - *Backend:* Built the `PUT` and `PATCH` API routes for record modifications and status changes.
  - *Testing & Deployment:* Ran full CRUD testing cycles and documented results in the test tracker.
- **Day 17 (19 June 2026)**
  - *All Roles:* Presented Review 2. Demonstrated active database reads, writes, and status transition workflows.
- **Day 18 (20 June 2026)**
  - *Frontend:* Programmed the `Reports.jsx` component using custom styled canvas graphs.
  - *Backend:* Programmed the `/api/reports/summary` aggregation route.
  - *Testing & Deployment:* Verified report metrics against database counts and exported a report as a CSV string.

### Week 4: Full Integration & Deployment
- **Day 19 (22 June 2026)**
  - *Frontend:* Implemented breadcrumbs and sidebar navigation. Added the metrics summary header.
  - *Backend:* Completed the `/api/dashboard/summary` endpoint. Connected all API links.
  - *Testing & Deployment:* Conducted integration testing with 10 records and resolved server response bugs.
- **Day 20 (23 June 2026)**
  - *Frontend:* Built the print/export layout for the student detail page.
  - *Backend:* Implemented SQL joins for the audit timeline query.
  - *Testing & Deployment:* Inserted 15 sample records to verify that details and charts reflect consistent values.
- **Day 21 (24 June 2026)**
  - *Frontend:* Styled custom load spinners, empty states, and conducted layout audits at 375px and 768px.
  - *Backend:* Added try-catch blocks to all routes and structured server-side error handlers.
  - *Testing & Deployment:* Conducted server stability test logs and verified exception responses.
- **Day 22 (25 June 2026)**
  - *Frontend & Backend & Testing:* Prepared environment variables and deployment scripts. Configured the app for public web hosting.
- **Day 23 (26 June 2026)**
  - *Frontend & Backend & Testing:* Finalized testing on public URLs. Fixed small CSS bugs on mobile viewports.
- **Day 24 (27 June 2026)**
  - *Frontend:* Recorded the demo video showing the entire user journey.
  - *Backend & Testing:* Finalized the project report text, compiled charts, and prepared the final PPT.

### Week 5: Presentation & Wrap-up
- **Day 25 (29 June 2026)**
  - *All Roles:* Submitted the final deliverables (GitHub repository URL, deployed live URL, PDF report, PPT, and video link).
- **Day 26 (30 June 2026)**
  - *All Roles:* Final internship review and evaluation completed. Internship officially closed.
