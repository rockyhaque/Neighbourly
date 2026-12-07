# Neighbourly Server Side (PostgreSQL Edition)

Effortlessly connect residents with trusted home service providers. Our E-Society Management platform ensures easy access to local experts for plumbing, electrical work, cleaning, and more within the community.

#### Live URL ➡️ https://neighbourly-beta.web.app
#### Repository ➡️ https://github.com/rockyhaque/Neighbourly

---

### ✅ Pre-seeded Demo Credentials

#### 👑 Admin Credentials
- **Email:** `admin@neighbourly.bd`
- **Password:** `Admin@2025`

#### 🏡 Resident Credentials
- **Email:** `resident@neighbourly.bd`
- **Password:** `Resident@2025`

#### 🛠️ Worker Credentials
- **Email:** `worker@neighbourly.bd`
- **Password:** `Worker@2025`

---

### 🚀 Key Features & Architecture
- **Database:** PostgreSQL (Neon Serverless)
- **Authentication:** Native JWT authentication (Access Token + Refresh Token flow)
- **Password Hashing:** Bcrypt.js with 10 salt rounds
- **RBAC Middleware:** Role-based access control for Admins, Workers, and Residents
- **Automatic Migration & Seeder:** Automatically initializes tables and seeds demo accounts
- **Token Rotation & Revocation:** Secure HTTP-only cookies and database-backed refresh token validation

### 🔑 Environment Configuration (.env)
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

### 🧪 Running Tests
```bash
npm test
```
Runs 19 automated integration tests covering the complete authentication, RBAC, service management, and booking lifecycles.
