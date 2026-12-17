# PSITS Contribution Transparency System — Project Summary

## Overview

This repository contains the full-stack **PSITS Contribution Transparency System**, built with a vanilla JavaScript ES-module frontend, a layered Node.js/Express backend API, embedded JSON Server persistence (`db.json`), receipt upload handling, and documentation.

## What Is Implemented

### Backend (`app/backend/`)
- **Layered Express API** (`src/app.js`, `src/server.js`) listening on `0.0.0.0:3000` by default (supporting local, LAN, and port-forwarded access), serving `/api/*` endpoints, `/uploads/*` receipt proofs, and the static frontend from `app/frontend/`.
- **Embedded JSON Server Host** (`src/repositories/jsonServerHost.js`) that automatically starts an internal JSON Server instance on `127.0.0.1:3001` backed by `app/data/json_data/db.json`.
- **Authentication & Role-Based Access Control** (`authRoutes.js`, `authService.js`, `authMiddleware.js`, `officersRoutes.js`):
  - Student registration, login/logout with scrypt password hashing and persisted sessions.
  - Officer verification and authorization request workflows.
  - Role guards restricting mutating endpoints to authenticated `officer` / `admin` accounts.
- **Core Financial & Tracking Services**:
  - **Members & Remittance** (`membersService.js`): member creation, search, status filtering, and sequential section sorting (`BSIT-1A` through `BSIT-4TAB`).
  - **Dynamic Deadline & Overdue Tracking** (`membersService.js`, `driveService.js`, `summaryService.js`, `ledgerService.js`): automatically evaluates `overdue` status against the active collection drive deadline and recalculates member balances/statuses when contributions are recorded or drive settings change.
  - **Ledger & Liquidation** (`ledgerService.js`, `expensesService.js`, `uploadMiddleware.js`): unified contribution/expense ledger and expense receipt uploads with relative `/uploads/receipts/...` URLs.
  - **Summary Reporting** (`summaryService.js`): real-time `totalCollected`, `totalUnpaid`, `totalExpenses`, `remainingBalance`, section rollups, and purpose utilization.
- **Database CLI & Seeding** (`src/utils/dbCli.js`, `src/utils/seedData.js`): supports `reset:db` and `create:admin`.

### Frontend (`app/frontend/`)
- Default landing page redirects to Sign In (`index.html` → `src/pages/registration_login.html#signin`), with desktop-consistent mobile auth styling and grouped 1st–4th Year class sections (`BSIT-1A` through `BSIT-4TAB`).
- Shared shell components (`sidebar.html`, `topbar.html`, `modals.js`, `load-components.js`) with light/dark theme persistence, role-based UI guards, and offline API notices.
- Origin-aware API service layer (`src/services/apiClient.js`, `authService.js`, `collectionsService.js`, `sessionService.js`, `apiErrors.js`) wired into all pages:
  - Registration & Login (`registration_login.html`)
  - Officer & Student Dashboards (`psits_dashboard.html`, `student_dashboard.html`)
  - Section Remittance (`section_remittance.html`, including **Record** button autofill)
  - Contribution Ledger (`contribution_ledger.html`)
  - Officer Authorization (`officer_authorization.html`)
  - Liquidation (`liquidation.html`)
  - Reports (`reports.html`)
  - Settings (`settings.html`)

### Documentation (`app/docs/`)
- `requirements.md` — Functional and non-functional system requirements.
- `architecture.md` — Layered architecture and data flow overview.
- `api-documentation.md` — Full REST API endpoint reference.

## Quick Commands

Run from `contribution-transparency/`:
- `npm start` (or `node app/backend/src/server.js`) — Start the Express server and embedded JSON Server.
- `npm run reset:db` (or `node app/backend/src/utils/dbCli.js reset`) — Reset `app/data/json_data/db.json` to an empty database structure.
- `npm run create:admin` (or `node app/backend/src/utils/dbCli.js create-admin`) — Create or update the default PSITS admin account.
