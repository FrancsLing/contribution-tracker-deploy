# PSITS Contribution Transparency System — Requirements

## 1. Purpose & Scope

The **PSITS (Philippine Society of Information Technology Students) Contribution System** is a centralized, transparency-first financial tracking platform for BSIT students and PSITS officers. It replaces manual logbooks and disconnected spreadsheets with structured member management, itemized contribution and expense logging, dynamic deadline tracking, and open financial visibility.

---

## 2. User Roles & Access Control

| Role | Capabilities |
| :--- | :--- |
| **Public / Student Member** | Read-only access to the transparency dashboard, active collection target/deadline, full contribution and expense ledger, section breakdowns, liquidation proofs, and summary reports. Can register a student account and sign in. |
| **PSITS Officer / Admin** | Full management access: add student members, record itemized contributions, log liquidation expenses with receipt proofs, configure collection drive target amounts and deadlines, and review/approve officer authorization requests. |

---

## 3. Functional Requirements

### 3.1 Authentication, Verification & Authorization
- **User Registration (`POST /api/auth/register`):** Students can register with Full Name, School Email, Student ID, Academic Section (`BSIT-1A` through `BSIT-4TAB`), and a strong password (minimum 8 characters with uppercase, lowercase, and numeric characters). Registration automatically links or creates a member roster record.
- **Session Login & Logout (`POST /api/auth/login`, `POST /api/auth/logout`):** Token-based authentication using hashed passwords and persisted sessions, with Sign In as the default landing page.
- **Officer Verification & Requests (`/api/officers/requests`, `/api/officers/verify`):** Officers/admins can review pending officer authorization requests and grant or revoke verified officer privileges.
- **Role-Based Enforcement:** All write endpoints (`POST /api/members`, `POST /api/contributions`, `POST /api/expenses`, `PUT /api/collection-drive`, and officer management routes) require an authenticated `officer` or `admin` role (`403 Forbidden` otherwise).

### 3.2 Member Directory & Section Organization
- **Member Roster (`GET /api/members`, `POST /api/members`):** Officers can add student members with full name, unique student ID, academic section (grouped by 1st–4th Year), target amount, and optional initial payment.
- **Search & Filtering:** Filter members by name or student ID, academic section, and payment status (`Paid`, `Partial`, `Unpaid`, `Late / Missing`).
- **Sequential Section Sorting:** Sort rosters sequentially by academic section (`section-asc` / `section-desc`, e.g., `BSIT-1A` through `BSIT-4TAB`), name, or amount paid.
- **Remittance Payment Autofill:** Clicking **Record** on a student row in Section Remittance autofills the student's details, section, remaining balance, active drive purpose, and today's date in the contribution modal.

### 3.3 Itemized Contributions & Open Ledger
- **Contribution Recording (`POST /api/contributions`):** Officers record payments with student details, section, purpose, amount, date, and optional receipt/reference label. Recording a contribution automatically updates the matched member's `paidAmount`, `remainingAmount`, `status`, and `overdue` flag.
- **Unified Ledger (`GET /api/ledger`):** Chronological, filterable view of all recorded contributions and expenses across the organization, supporting search, type filter, section filter, and date range (`dateFrom` / `dateTo`).

### 3.4 Target Amount, Deadline & Overdue Tracking
- **Collection Drive Configuration (`GET /api/collection-drive`, `PUT /api/collection-drive`):** Officers can configure the active collection drive title, purpose, period, target contribution amount, and official deadline (`YYYY-MM-DD`).
- **Automatic Payment Status:** Members are categorized as `Paid` (`paidAmount >= targetAmount`), `Partial` (`0 < paidAmount < targetAmount`), or `Unpaid` (`paidAmount === 0`).
- **Dynamic Overdue Detection:** Members with unpaid or partial balances (`paidAmount < targetAmount`) are automatically flagged as `overdue` once the active drive's deadline has passed, and cleared when paid in full or when the deadline is extended.

### 3.5 Summary Reports & Liquidation
- **Financial Summary (`GET /api/summary`):** Computes overall `totalCollected`, `totalUnpaid`, `totalExpenses`, `remainingBalance`, contributor counts (`paidCount`, `partialCount`, `unpaidCount`, `participationRate`), sequential section breakdowns with overdue indicators, and purpose utilization metrics.
- **Liquidation & Receipts (`GET /api/expenses`, `POST /api/expenses`):** Officers log organizational expenses with optional receipt uploads served under `/uploads`, enabling transparent fund auditing.

---

## 4. Non-Functional Requirements

- **Usability & Responsive Layout:** High-contrast UI with light/dark theme support (`localStorage` persistence), desktop-consistent mobile auth layout, responsive sidebar/topbar navigation, and clear color-coded status badges.
- **Network & Port-Forwarding Support:** Express binds to `0.0.0.0:3000` by default and the frontend API client dynamically resolves `window.location.origin + "/api"` so LAN and port-forwarded connections work seamlessly.
- **Security & Validation:** Server-side input validation across all routes, scrypt password hashing, and strict role guards on mutating endpoints.
