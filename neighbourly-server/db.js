const { Pool } = require("pg");
const net = require("net");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("FATAL: DATABASE_URL environment variable is not defined!");
}

const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
  stream: () => {
    const s = new net.Socket();
    const orig = s.connect.bind(s);
    s.connect = (port, host) =>
      orig({ port, host, family: 4, autoSelectFamily: false });
    return s;
  },
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle PostgreSQL client", err);
});

const query = (text, params) => pool.query(text, params);

const initDb = async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        photo TEXT,
        role VARCHAR(50) NOT NULL DEFAULT 'resident',
        status VARCHAR(50) NOT NULL DEFAULT 'Verified',
        refresh_token TEXT,
        timestamp BIGINT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
      CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
    `);

    // 2. Services table
    await client.query(`
      CREATE TABLE IF NOT EXISTS services (
        id VARCHAR(64) PRIMARY KEY,
        service_title VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        phone VARCHAR(50),
        address TEXT,
        sex VARCHAR(50),
        about_me TEXT,
        experience VARCHAR(100),
        additional_notes TEXT,
        skills TEXT,
        shift VARCHAR(50),
        availability_status VARCHAR(50) DEFAULT 'Available',
        start_time VARCHAR(50),
        end_time VARCHAR(50),
        rate NUMERIC DEFAULT 500,
        worker JSONB NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_services_category ON services (category);
      CREATE INDEX IF NOT EXISTS idx_services_worker_email ON services ((worker->>'email'));
    `);

    // 3. Bookings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id VARCHAR(64) PRIMARY KEY,
        resident JSONB NOT NULL,
        service JSONB NOT NULL,
        booking_date TIMESTAMPTZ DEFAULT NOW(),
        status BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_bookings_resident_email ON bookings ((resident->>'email'));
      CREATE INDEX IF NOT EXISTS idx_bookings_worker_email ON bookings ((service->'worker'->>'email'));
    `);

    await client.query("COMMIT");
    console.log("PostgreSQL database tables initialized successfully.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Error initializing PostgreSQL schema:", err);
    throw err;
  } finally {
    client.release();
  }
};

module.exports = {
  pool,
  query,
  initDb,
};

