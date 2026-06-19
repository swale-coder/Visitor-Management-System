# AMC Smart Visitor Management System
**Powered by Aiventra AI**

A QR-based visitor registration and digital pass system built for Ahmedabad Municipal Corporation (AMC). This is a demo-ready MVP.

## Quick Start (Demo Mode — zero setup)

This MVP ships with a **zero-config JSON datastore** so you (or anyone) can run the full demo in under a minute, with no MySQL server required.

```bash
npm install
npm run seed     # creates demo Admin & Security users
npm start        # starts server on http://localhost:4000
```

Open your browser at **http://localhost:4000**

### Demo Logins
| Role     | Email                  | Password     |
|----------|------------------------|--------------|
| Admin    | admin@amc.gov.in       | admin123     |
| Security | security@amc.gov.in    | security123  |

## Demo Walkthrough

1. **Homepage (`/`)** — simulates the reception kiosk QR display.
2. Click **"I scanned it"** (or scan the QR with your phone if on the same network) → opens **Visitor Registration**.
3. Fill the form, capture/upload a photo, submit. You'll land on a **pending** status screen.
4. Open **Admin Login** (`/admin-login.html`) in another tab → login → see the visitor in **Admin Dashboard**, with live stats (Total / Pending / Approved / Checked In / Checked Out).
5. Click **Approve** → a digital pass with QR code is generated automatically.
6. The visitor's pass page (`/pass.html`) auto-shows the QR pass once approved (click "Refresh status").
7. Open **Security Login** (`/security-login.html`) → login → **Security Scanner** page.
8. Scan the visitor's QR (via camera, or paste the pass code manually) →
   - 1st scan: **Confirm Check-In**
   - 2nd scan: **Confirm Check-Out**

## Tech Stack

- **Frontend:** Plain HTML + TailwindCSS (CDN) + vanilla JS — fast, dependency-free, fully responsive. (No build step needed for the demo; see `NOTES.md` for the React/TS upgrade path.)
- **Backend:** Node.js + Express
- **Auth:** JWT + bcrypt password hashing
- **QR Generation:** `qrcode` npm package
- **QR Scanning:** `html5-qrcode` (browser camera scanning)
- **Database (demo):** Lightweight JSON file store (`backend/data/store.json`) mirroring the exact MySQL schema below — swap in MySQL in minutes using `mysql-schema.sql` and `mysql2`.

## MySQL Schema (Production)

See `mysql-schema.sql` in the project root. Tables: `users`, `visitors`, `visitor_passes`, `visit_logs` — exactly as specified, fully relational with foreign keys.

To switch to real MySQL:
1. Run `mysql-schema.sql` against your MySQL server.
2. Install `mysql2` (already in `package.json`).
3. Replace `backend/db.js` calls with `mysql2` pool queries (the function signatures `insert/find/filter/update/all` make this a drop-in swap — see comments in `backend/db.js`).

## API Routes

| Method | Route                          | Auth          | Description                          |
|--------|--------------------------------|---------------|---------------------------------------|
| POST   | `/auth/login`                  | -             | Login (admin/security)                |
| POST   | `/visitor/register`            | -             | Visitor submits registration + photo  |
| GET    | `/visitor/status/:id`          | -             | Visitor checks their own status/pass  |
| GET    | `/admin/visitors`               | Admin         | List/search/filter visitors           |
| GET    | `/admin/stats`                  | Admin         | Dashboard stats                       |
| POST   | `/admin/approve/:id`            | Admin         | Approve + auto-generate QR pass       |
| POST   | `/admin/reject/:id`             | Admin         | Reject visitor                        |
| POST   | `/security/scan`                | Security/Admin| Look up a scanned pass code           |
| POST   | `/security/checkin/:id`         | Security/Admin| Mark pass as checked in               |
| POST   | `/security/checkout/:id`        | Security/Admin| Mark pass as checked out              |

## Project Structure

```
amc-vms/
├── backend/
│   ├── server.js        # Express app & all routes
│   ├── db.js             # JSON datastore (demo DB layer)
│   ├── auth.js           # JWT helpers & middleware
│   ├── seed.js            # Seeds demo admin/security users
│   ├── data/store.json    # Auto-created demo database file
│   └── uploads/           # Visitor photo uploads
├── public/                # Frontend pages (HTML+Tailwind+JS)
│   ├── index.html             # Reception QR kiosk display
│   ├── register.html          # Visitor registration form
│   ├── pass.html               # Visitor digital pass / status
│   ├── admin-login.html
│   ├── admin-dashboard.html
│   ├── security-login.html
│   └── security-scanner.html
├── mysql-schema.sql       # Production MySQL schema
├── package.json
└── README.md
```

## Notes

- No SMS/Email integration (per MVP scope) — status is checked via the pass page / dashboard.
- Mobile responsive throughout (Tailwind).
- Reset demo data anytime: `npm run seed` (wipes visitors/passes, keeps fresh admin/security accounts).
- Default ports: backend on `4000`. Change via `PORT` env var.
