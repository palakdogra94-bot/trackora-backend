# trackOra – Node.js Backend

Express.js + Sequelize backend that replaces the Laravel PHP backend with identical API endpoints and JSON response shapes.

---

## Requirements

| Tool | Version |
|------|---------|
| Node.js | ≥ 18 |
| npm | ≥ 9 |
| MySQL | ≥ 8 |

---

## Quick Start

### 1. Install dependencies

```bash
cd backend-node
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your database credentials, JWT secret, and mail settings.

Key variables:

```
APP_PORT=8000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=trackora
DB_USER=root
DB_PASS=

JWT_SECRET=OQy75zMkHPNTW9USNWhxR1OQFj7oTwAuZWLhIcdtYCAkDvZhMVvN8MooMZ4Rb8P7
JWT_TTL_MINUTES=1440

MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=587
MAIL_USER=
MAIL_PASS=
MAIL_FROM=noreply@trackora.app
```

### 3. Create the database

```sql
CREATE DATABASE trackora CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Run migrations (create / sync tables)

```bash
npm run db:migrate
```

To reset all tables (**destructive**):

```bash
npm run db:migrate:fresh
```

### 5. Start the server

Development (auto-restart on file changes):
```bash
npm run dev
```

Production:
```bash
npm start
```

The API will be available at `http://localhost:8000/api`.

---

## Project Structure

```
backend-node/
├── src/
│   ├── app.js                  # Express app entry point
│   ├── config/
│   │   ├── database.js         # Sequelize connection
│   │   └── logger.js           # Winston logger
│   ├── controllers/            # Route handlers
│   │   ├── AuthController.js
│   │   ├── AdminUserController.js
│   │   ├── AttendanceController.js
│   │   ├── LocationController.js
│   │   ├── JobController.js
│   │   ├── OrderController.js
│   │   ├── InventoryController.js
│   │   ├── StaffController.js
│   │   ├── ExpenseController.js
│   │   ├── LeaveController.js
│   │   ├── ProductionAlertController.js
│   │   └── ReportController.js
│   ├── database/
│   │   └── migrate.js          # Table sync script
│   ├── helpers/
│   │   ├── geoHelper.js        # Haversine distance, speed, stops
│   │   └── response.js         # Standardised JSON helpers
│   ├── middleware/
│   │   ├── auth.js             # JWT authenticate
│   │   ├── role.js             # RBAC requireRole()
│   │   ├── tenant.js           # company_id check
│   │   ├── errorHandler.js     # Global error handler
│   │   └── upload.js           # Multer file upload
│   ├── models/
│   │   └── index.js            # All 14 Sequelize models + associations
│   ├── routes/
│   │   ├── index.js            # Mounts all routers under /api
│   │   ├── auth.js
│   │   ├── adminUsers.js
│   │   ├── attendance.js
│   │   ├── location.js
│   │   ├── jobs.js
│   │   ├── orders.js
│   │   ├── inventory.js
│   │   ├── staff.js
│   │   ├── expenses.js
│   │   ├── leaves.js
│   │   ├── productionAlerts.js
│   │   └── reports.js
│   └── services/
│       └── mailer.js           # Nodemailer + low-stock email
├── storage/
│   └── app/
│       └── public/             # Uploaded files served at /storage/...
├── .env.example
├── package.json
└── README.md
```

---

## API Endpoints

All responses follow the shape:

```json
{
  "success": true,
  "message": "...",
  "data": { ... }
}
```

Paginated responses include:

```json
{
  "success": true,
  "data": { "data": [...], "meta": { "total": 100, "page": 1, "per_page": 20, "last_page": 5 } }
}
```

### Auth (`/api/auth`)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/register` | Register new company + admin |
| POST | `/login` | Login (rate-limited) |
| POST | `/logout` | Logout (invalidates token) |
| POST | `/refresh` | Refresh JWT |
| GET | `/me` | Current user |
| POST | `/forgot-password` | Send OTP to email |
| POST | `/verify-otp` | Verify OTP + reset password |

### Super Admin – Admin Users (`/api/admin-users`)

Requires `super_admin` role.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List all company admins |
| GET | `/employees` | List all employees across companies |
| POST | `/` | Create new admin + company |
| PUT | `/:id` | Update admin |
| DELETE | `/:id` | Delete admin |
| PATCH | `/:id/toggle-block` | Block / unblock admin |

### Attendance (`/api/attendance`)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/punch-in` | Punch in (selfie upload optional) |
| POST | `/punch-out` | Punch out |
| GET | `/today` | Today's record for current user |
| GET | `/history` | Paginated history with date filter |

### Location (`/api/location`)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/update` | Send current location |
| POST | `/batch-sync` | Batch sync up to 100 location points |
| GET | `/route` | Get route for current user today |
| GET | `/route/:userId` | Get route for a specific user (admin) |
| GET | `/live` | Live locations of all punched-in staff (admin) |

### Jobs (`/api/jobs`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List jobs (employees see own) |
| POST | `/` | Create job (admin) |
| GET | `/:id` | Job detail |
| PUT | `/:id` | Update job (admin) |
| POST | `/complete` | Mark job complete with GPS validation |

### Orders (`/api/orders`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List orders |
| POST | `/` | Create order (with inventory stock warnings) |
| PUT | `/:id/approve` | Approve / reject order (admin) |

### Inventory (`/api/inventory`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List items (search by name) |
| GET | `/low-stock` | Items at or below minimum stock |
| POST | `/` | Create item (admin) |
| PUT | `/:id` | Update item (admin) |
| DELETE | `/:id` | Soft-delete item (admin) |

### Staff (`/api/staff`) — admin only

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List staff |
| POST | `/` | Create staff member |
| PUT | `/:id` | Update staff member |
| DELETE | `/:id` | Delete staff member |
| PUT | `/:id/permissions` | Set permissions |

### Expenses (`/api/expenses`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List expenses |
| POST | `/` | Submit expense (receipt upload optional) |
| PUT | `/:id/approve` | Approve / reject (admin) |

### Leaves (`/api/leaves`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List leave requests |
| POST | `/` | Apply for leave (overlap check) |
| PUT | `/:id/approve` | Approve / reject (admin) |

### Production Alerts (`/api/production-alerts`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List alerts |
| POST | `/` | Create alert |
| PATCH | `/:id/acknowledge` | Acknowledge (admin) |
| PATCH | `/:id/resolve` | Resolve (admin) |

### Reports (`/api/reports`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/dashboard` | Dashboard counts for today |
| GET | `/daily?date=YYYY-MM-DD` | Full daily report (admin) |

---

## npm Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `start` | `node src/app.js` | Production start |
| `dev` | `nodemon src/app.js` | Development with auto-restart |
| `db:migrate` | `node src/database/migrate.js` | Sync tables (ALTER, non-destructive) |
| `db:migrate:fresh` | `node src/database/migrate.js --force` | Drop + recreate all tables |

---

## Switching the Frontend

Update `apiUrl` in both frontend environment files to point to this server:

- `admin/src/environments/environment.ts` → `apiUrl: 'http://localhost:8000/api'`
- `mobile/src/environments/environment.ts` → `apiUrl: 'http://localhost:8000/api'`

No other frontend changes are needed — all endpoint paths and response shapes are identical to the Laravel backend.

---

## Notes

- **JWT tokens** are stored server-side in the `active_tokens` JSON column on the users table. Logout invalidates the token immediately.
- **Uploaded files** land in `storage/app/public/` and are served at `/storage/...`.
- **Low stock emails** are sent automatically when an inventory item's `available_stock` falls to or below `minimum_stock_level`.
- **Brute-force protection** on `/api/auth/login` – max 5 attempts per 15 minutes (configurable via `MAX_LOGIN_ATTEMPTS` / `LOGIN_LOCKOUT_MINUTES`).
