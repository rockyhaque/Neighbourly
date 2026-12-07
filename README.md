# Neighbourly | Bridging Residents and Reliable Service Providers

<img src="./neighbourly-client/public/logo.png" align="right" width="110" height="110" />

Effortlessly connect residents with trusted home service providers. Our E-Society Management platform ensures easy access to local experts for plumbing, electrical work, cleaning, and more within the community.

#### Live URL ➡️ https://neighbourly-beta.web.app
#### Repository ➡️ https://github.com/rockyhaque/Neighbourly
#### Frontend ➡️ `neighbourly-client/`
#### Backend ➡️ `neighbourly-server/`

---

### ✅ Pre-seeded Demo Credentials

You can use the one-click demo buttons on the login page or enter these credentials:

#### 👑 Admin Demo
- **Email:** `admin@neighbourly.bd`
- **Password:** `Admin@2025`
- **Role:** `admin`

#### 🏡 Resident Demo
- **Email:** `resident@neighbourly.bd`
- **Password:** `Resident@2025`
- **Role:** `resident`

#### 🛠️ Worker Demo
- **Email:** `worker@neighbourly.bd`
- **Password:** `Worker@2025`
- **Role:** `worker`

---

### 🚀 Database & Architecture Migration (MongoDB ➡️ PostgreSQL)

The project has been migrated from MongoDB to **PostgreSQL** (powered by Neon Serverless PostgreSQL):
- **Database Engine:** PostgreSQL 18.6 with connection pooling (`pg.Pool`)
- **Schema:** Relational tables with JSONB support (`users`, `services`, `bookings`)
- **Authentication:** Native JWT architecture featuring **Access Tokens** (`15m` expiry) and **Refresh Tokens** (`7d` expiry) with token rotation, revocation, and secure HTTP-only cookies.
- **Removed Firebase & Google Auth:** Self-contained, secure authentication with `bcryptjs` password hashing and REST API endpoints.
- **Seeded Datasets:** Automatically initializes tables and seeds sample data for admin, worker, resident, listings, and bookings.

---

### 📦 Setup & Running the Project

#### 1. Backend (`neighbourly-server/`)
```bash
cd neighbourly-server

# Copy environment template
cp .env.example .env

# Install dependencies
npm install

# Run automated tests (19 integration tests)
npm test

# Start the server (runs on port 5000)
npm run dev
```

**Environment Variables (`neighbourly-server/.env`):**
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
ACCESS_TOKEN_SECRET=your_jwt_access_token_secret_here
REFRESH_TOKEN_SECRET=your_jwt_refresh_token_secret_here
ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

#### 2. Frontend (`neighbourly-client/`)
```bash
cd neighbourly-client

# Copy environment template
cp .env.example .env

# Install dependencies
npm install

# Build production bundle
npm run build

# Start development server
npm run dev
```

**Environment Variables (`neighbourly-client/.env`):**
```env
VITE_API_URL=http://localhost:5000
VITE_IMGBB_API_KEY=
```

---

### 🧪 Integration Testing
The project includes automated integration tests:
```bash
npm --prefix neighbourly-server test
```
All 19 test cases verify:
- Health check & server status
- Demo account logins (Admin, Resident, Worker)
- New user registration with password hashing
- Access token verification and expiration handling
- Refresh token issuance and rotation
- Role-Based Access Control (Admin-only and Worker-only route guards)
- Full CRUD for Services
- Full CRUD for Bookings
- Logout token invalidation
