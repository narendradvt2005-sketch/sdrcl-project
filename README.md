# Student Disciplinary Record & Counselling Log (SDRCL)
### Academic Reference Project
**Company:** Sri Gowthami Educational Institutions  
**Internship Duration:** 01 June 2026 - 30 June 2026 (26 Working Days)

---

This repository contains the complete implementation of the **Student Disciplinary Record & Counselling Log (SDRCL)** web application built for Sri Gowthami Educational Institutions. The system is designed to centralize and automate tracking of student behavior infractions, counselling progress, parent agreements, and disciplinary resolutions.

## Key Features

1. **Role-based Simulator**: Easily simulate different campus roles:
   - **Staff / Counsellor**: Inputs records, logs counselling and parent sessions.
   - **Administrator**: Complete data control, views systemic audit trails.
   - **Management**: Views aggregated reports, distributions, and exports data.
2. **Core Disciplinary Logic Engine**:
   - **Repeat Offender Escalation**: Automatically raises incident severity to `High` on the student's 3rd active record.
   - **Deadline Reminders**: Flags active incidents older than 7 days as `Overdue` for counselling.
   - **Parent Meeting Mandate**: Restricts resolving/completing High severity incidents until parent conferences are logged.
   - **Action Plan Validation**: Enforces descriptive improvement action plan logging before case completion.
3. **Traceable Timeline History**: Links every record change directly to database audit logs, building an interactive case lifecycle tracker.
4. **Analytics Reports**: Campus charts, severity ratios, and time-series line trends with a CSV report exporter.
5. **Aesthetic UI**: Responsive glassmorphic layout with custom Outfit/Inter typography, animated charts, and dark mode toggling.

---

## Tech Stack
- **Frontend**: HTML5, CSS3 (Vanilla design tokens, responsive grid, glassmorphism), JavaScript (React.js, Vite build tool).
- **Backend**: Node.js, Express.js.
- **Database**: Portable Database Adapter supporting JSON file storage (default for zero-setup local dev), PostgreSQL (`pg` driver), and MySQL (`mysql2` driver).
- **Testing**: Built-in HTTP integration test suite running on Node.js.

---

## Directory Structure
```
SDRCL-PROJECT/
├── docs/                # Academic documentation & day-wise logbooks
│   └── docs_all.md
├── tests/               # Test tracker spreadsheet & integration test script
│   ├── test_tracker.json
│   └── test_runner.js
├── backend/             # Express.js REST API server
│   ├── db.js            # DB adapter (JSON / PostgreSQL / MySQL)
│   ├── server.js        # API server and business rules
│   └── package.json
├── frontend/            # React.js SPA frontend
│   ├── src/             # App routing, components, and design system CSS
│   ├── index.html       # HTML entrypoint
│   └── package.json
└── README.md            # Setup and execution guide
```

---

## Getting Started

### 1. Prerequisites
- **Node.js**: Version 18.0.0 or higher is required.

### 2. Backend Installation & Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. (Optional) Configure environment variables in a `.env` file inside `backend/`:
   ```env
   PORT=5000
   DB_TYPE=json      # Use 'postgres' or 'mysql' for production databases
   DATABASE_URL=     # e.g., postgresql://username:password@localhost:5432/sdrcl
   ```
4. Start the backend server:
   ```bash
   npm start
   ```
   *The server will spin up on `http://localhost:5000`.*

### 3. Frontend Installation & Setup
1. Open a new terminal tab and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Launch the Vite dev server:
   ```bash
   npm run dev
   ```
   *The client app will launch locally on `http://localhost:3000`.*

---

## Running Automated Integration Tests
A built-in script tests the Express API end-to-end (verifying health checks, input validations, repeat offender escalation, parent meeting blocks, and audit records).

To execute the test runner:
1. Navigate to the root directory:
   ```bash
   cd SDRCL-PROJECT
   ```
2. Run the test runner script:
   ```bash
   node tests/test_runner.js
   ```
   *This will automatically launch a test server instance, query it through various mock scenarios, assert results, and close the server on completion.*
