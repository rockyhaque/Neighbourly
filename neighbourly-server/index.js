const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, ".env") });
const { query, initDb } = require("./db");
const { seedDatabase } = require("./seed");

const app = express();
const port = process.env.PORT || 5001;

// JWT configuration
const ACCESS_TOKEN_SECRET =
  process.env.ACCESS_TOKEN_SECRET || "default_neighbourly_access_secret_key_2026";
const REFRESH_TOKEN_SECRET =
  process.env.REFRESH_TOKEN_SECRET || "default_neighbourly_refresh_secret_key_2026";
const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN || "15m";
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || "7d";

// CORS configuration
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
  "https://neighbourly-beta.web.app",
];
if (process.env.CLIENT_URL && !allowedOrigins.includes(process.env.CLIENT_URL)) {
  allowedOrigins.push(process.env.CLIENT_URL);
}

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Permissive in dev/testing
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

// Serialization helpers to guarantee 100% compatibility with frontend
function formatUser(row) {
  if (!row) return null;
  const userTimestamp = row.timestamp
    ? Number(row.timestamp)
    : new Date(row.created_at || Date.now()).getTime();

  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    displayName: row.name,
    email: row.email,
    photo: row.photo || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop",
    photoURL: row.photo || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop",
    role: row.role || "resident",
    status: row.status || "Verified",
    timestamp: userTimestamp,
    created_at: row.created_at,
    updated_at: row.updated_at,
    metadata: {
      creationTime: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      lastSignInTime: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
    },
  };
}

function formatService(row) {
  if (!row) return null;
  let worker = row.worker;
  if (typeof worker === "string") {
    try {
      worker = JSON.parse(worker);
    } catch (e) {
      worker = {};
    }
  }

  return {
    _id: row.id,
    id: row.id,
    service_title: row.service_title,
    category: row.category,
    phone: row.phone,
    address: row.address,
    sex: row.sex,
    about_me: row.about_me,
    experience: row.experience,
    additional_notes: row.additional_notes,
    skills: row.skills,
    shift: row.shift,
    availability_status: row.availability_status || "Available",
    start_time: row.start_time,
    end_time: row.end_time,
    rate: Number(row.rate) || 500,
    worker,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function formatBooking(row) {
  if (!row) return null;
  let resident = row.resident;
  if (typeof resident === "string") {
    try {
      resident = JSON.parse(resident);
    } catch (e) {
      resident = {};
    }
  }

  let service = row.service;
  if (typeof service === "string") {
    try {
      service = JSON.parse(service);
    } catch (e) {
      service = {};
    }
  }

  return {
    _id: row.id,
    id: row.id,
    resident,
    service,
    bookingDate: row.booking_date,
    booking_date: row.booking_date,
    status: row.status !== false,
    created_at: row.created_at,
  };
}

// Token generation helpers
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user.id || user._id,
      email: user.email,
      role: user.role,
      name: user.name || user.displayName,
    },
    ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
  );
};

const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user.id || user._id,
      email: user.email,
    },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
  );
};

const setAuthCookies = (res, accessToken, refreshToken) => {
  const isProduction = process.env.NODE_ENV === "production";
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  };

  // Set access token cookie (both "accessToken" and legacy "token" for maximum compatibility)
  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000, // 15 mins
  });

  res.cookie("token", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000,
  });

  if (refreshToken) {
    res.cookie("refreshToken", refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
  }
};

const clearAuthCookies = (res) => {
  const isProduction = process.env.NODE_ENV === "production";
  const clearOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  };

  res.clearCookie("accessToken", clearOptions);
  res.clearCookie("token", clearOptions);
  res.clearCookie("refreshToken", clearOptions);
};

// Safe email sender
const sendEmail = (emailAddress, emailData) => {
  if (!process.env.TRANSPORTER_EMAIL || !process.env.TRANSPORTER_PASS) {
    console.log(`[Email simulation] To: ${emailAddress} | Subject: ${emailData?.subject}`);
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: process.env.TRANSPORTER_EMAIL,
        pass: process.env.TRANSPORTER_PASS,
      },
    });

    const mailBody = {
      from: `"Neighbourly" <${process.env.TRANSPORTER_EMAIL}>`,
      to: emailAddress,
      subject: emailData.subject,
      html: emailData.message,
    };

    transporter.sendMail(mailBody, (error, info) => {
      if (error) {
        console.error("Email send error:", error.message);
      } else {
        console.log("Email Sent: " + info.response);
      }
    });
  } catch (err) {
    console.error("Nodemailer transport error:", err.message);
  }
};

// Verify JWT token middleware
const verifyToken = async (req, res, next) => {
  let token = null;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } else if (req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).send({ message: "unauthorized access" });
  }

  jwt.verify(token, ACCESS_TOKEN_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).send({ message: "unauthorized access", error: err.name });
    }
    req.user = decoded;
    next();
  });
};

// Verify admin middleware
const verifyAdmin = async (req, res, next) => {
  const user = req.user;
  if (!user?.email) {
    return res.status(401).send({ message: "Unauthorized Access" });
  }

  try {
    const result = await query("SELECT * FROM users WHERE email = $1", [user.email]);
    const dbUser = result.rows[0];
    if (!dbUser || dbUser.role !== "admin") {
      return res.status(403).send({ message: "Unauthorized Access - Admins only" });
    }
    next();
  } catch (err) {
    res.status(500).send({ message: "Database query error", error: err.message });
  }
};

// Verify worker middleware
const verifyWorker = async (req, res, next) => {
  const user = req.user;
  if (!user?.email) {
    return res.status(401).send({ message: "Unauthorized Access" });
  }

  try {
    const result = await query("SELECT * FROM users WHERE email = $1", [user.email]);
    const dbUser = result.rows[0];
    if (!dbUser || dbUser.role !== "worker") {
      return res.status(403).send({ message: "Unauthorized Access - Workers only" });
    }
    next();
  } catch (err) {
    res.status(500).send({ message: "Database query error", error: err.message });
  }
};

// ==================== AUTHENTICATION APIs ====================

// Register new user
const handleRegister = async (req, res) => {
  try {
    const { name, email, password, photo, role } = req.body;

    if (!email || !password) {
      return res.status(400).send({ message: "Email and password are required" });
    }

    // Check if user already exists
    const checkUser = await query("SELECT * FROM users WHERE email = $1", [email]);
    if (checkUser.rows.length > 0) {
      return res.status(400).send({ message: "User already exists with this email" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const id = "user-" + crypto.randomUUID();
    const assignedRole = role || "resident";
    const assignedStatus = "Verified";
    const userPhoto =
      photo ||
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop";
    const timestamp = Date.now();

    const insertResult = await query(
      `
      INSERT INTO users (id, name, email, password_hash, photo, role, status, timestamp)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `,
      [
        id,
        name || email.split("@")[0],
        email,
        passwordHash,
        userPhoto,
        assignedRole,
        assignedStatus,
        timestamp,
      ]
    );

    const newUser = insertResult.rows[0];
    const accessToken = generateAccessToken(newUser);
    const refreshToken = generateRefreshToken(newUser);

    // Store active refresh token in database
    await query("UPDATE users SET refresh_token = $1 WHERE id = $2", [
      refreshToken,
      newUser.id,
    ]);

    setAuthCookies(res, accessToken, refreshToken);

    sendEmail(email, {
      subject: "Welcome to Neighbourly",
      message: `Reliable Workers, Right at Your Doorstep. Thanks for joining Neighbourly! 🌼`,
    });

    const formatted = formatUser(newUser);
    res.status(201).send({
      success: true,
      message: "Registration successful",
      user: formatted,
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      refreshExpiresIn: REFRESH_TOKEN_EXPIRES_IN,
    });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).send({ message: "Internal server error during registration", error: err.message });
  }
};

app.post("/auth/register", handleRegister);
app.post("/register", handleRegister);

// Login existing user
const handleLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).send({ message: "Email and password are required" });
    }

    const result = await query("SELECT * FROM users WHERE email = $1", [email]);
    if (result.rows.length === 0) {
      return res.status(401).send({ message: "Invalid email or password" });
    }

    const dbUser = result.rows[0];

    // If password_hash exists, compare it; if user was created without password, check fallback
    let isMatch = false;
    if (dbUser.password_hash) {
      isMatch = await bcrypt.compare(password, dbUser.password_hash);
    }

    if (!isMatch) {
      return res.status(401).send({ message: "Invalid email or password" });
    }

    const accessToken = generateAccessToken(dbUser);
    const refreshToken = generateRefreshToken(dbUser);

    // Save refresh token in database
    await query("UPDATE users SET refresh_token = $1, updated_at = NOW() WHERE id = $2", [
      refreshToken,
      dbUser.id,
    ]);

    setAuthCookies(res, accessToken, refreshToken);

    const formatted = formatUser(dbUser);
    res.send({
      success: true,
      message: "Login successful",
      user: formatted,
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      refreshExpiresIn: REFRESH_TOKEN_EXPIRES_IN,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).send({ message: "Internal server error during login", error: err.message });
  }
};

app.post("/auth/login", handleLogin);
app.post("/login", handleLogin);

// Refresh Access Token using Refresh Token
const handleRefreshToken = async (req, res) => {
  try {
    const incomingRefreshToken =
      req.cookies?.refreshToken || req.body?.refreshToken;

    if (!incomingRefreshToken) {
      return res.status(401).send({ message: "Refresh token is required" });
    }

    let decoded;
    try {
      decoded = jwt.verify(incomingRefreshToken, REFRESH_TOKEN_SECRET);
    } catch (err) {
      clearAuthCookies(res);
      return res.status(401).send({ message: "Invalid or expired refresh token" });
    }

    const result = await query("SELECT * FROM users WHERE email = $1", [decoded.email]);
    if (result.rows.length === 0) {
      clearAuthCookies(res);
      return res.status(401).send({ message: "User not found" });
    }

    const dbUser = result.rows[0];

    if (dbUser.refresh_token !== incomingRefreshToken) {
      clearAuthCookies(res);
      return res.status(403).send({ message: "Refresh token has been revoked or replaced" });
    }

    // Generate new access token and rotated refresh token
    const newAccessToken = generateAccessToken(dbUser);
    const newRefreshToken = generateRefreshToken(dbUser);

    await query("UPDATE users SET refresh_token = $1, updated_at = NOW() WHERE id = $2", [
      newRefreshToken,
      dbUser.id,
    ]);

    setAuthCookies(res, newAccessToken, newRefreshToken);

    res.send({
      success: true,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      refreshExpiresIn: REFRESH_TOKEN_EXPIRES_IN,
      user: formatUser(dbUser),
    });
  } catch (err) {
    console.error("Token refresh error:", err);
    res.status(500).send({ message: "Internal server error during token refresh" });
  }
};

app.post("/auth/refresh", handleRefreshToken);
app.post("/refresh-token", handleRefreshToken);

// Logout
const handleLogout = async (req, res) => {
  try {
    const incomingRefreshToken =
      req.cookies?.refreshToken || req.body?.refreshToken;

    if (incomingRefreshToken) {
      try {
        const decoded = jwt.verify(incomingRefreshToken, REFRESH_TOKEN_SECRET);
        await query("UPDATE users SET refresh_token = NULL WHERE email = $1", [
          decoded.email,
        ]);
      } catch (e) {
        // Token was invalid or expired, continue clearing cookies
      }
    }

    clearAuthCookies(res);
    res.send({ success: true, message: "Logged out successfully" });
  } catch (err) {
    clearAuthCookies(res);
    res.status(500).send({ message: "Logout error", error: err.message });
  }
};

app.post("/auth/logout", handleLogout);
app.get("/logout", handleLogout);

// Current user profile from token
app.get("/auth/me", verifyToken, async (req, res) => {
  try {
    const result = await query("SELECT * FROM users WHERE email = $1", [req.user.email]);
    if (result.rows.length === 0) {
      return res.status(404).send({ message: "User not found" });
    }
    res.send({ success: true, user: formatUser(result.rows[0]) });
  } catch (err) {
    res.status(500).send({ message: "Error fetching user profile", error: err.message });
  }
});

// Backward-compatible JWT endpoint
app.post("/jwt", async (req, res) => {
  try {
    const user = req.body;
    const email = user?.email;
    let dbUser = null;

    if (email) {
      const result = await query("SELECT * FROM users WHERE email = $1", [email]);
      if (result.rows.length > 0) {
        dbUser = result.rows[0];
      }
    }

    const payload = dbUser
      ? { id: dbUser.id, email: dbUser.email, role: dbUser.role, name: dbUser.name }
      : { email: user?.email || "user@neighbourly.com" };

    const token = jwt.sign(payload, ACCESS_TOKEN_SECRET, {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
    });
    const refreshToken = jwt.sign({ email: payload.email }, REFRESH_TOKEN_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN,
    });

    setAuthCookies(res, token, refreshToken);
    res.send({ success: true, accessToken: token, refreshToken });
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// ==================== USER APIs ====================

// Save or update user (PUT /user)
app.put("/user", async (req, res) => {
  try {
    const user = req.body;
    const email = user?.email;

    if (!email) {
      return res.status(400).send({ message: "User email is required" });
    }

    const check = await query("SELECT * FROM users WHERE email = $1", [email]);

    if (check.rows.length > 0) {
      const existing = check.rows[0];
      if (user?.status === "Requested") {
        const updateRes = await query(
          "UPDATE users SET status = $1, updated_at = NOW() WHERE email = $2 RETURNING *",
          [user.status, email]
        );
        return res.send(formatUser(updateRes.rows[0]));
      } else {
        return res.send(formatUser(existing));
      }
    }

    // New user insertion
    const id = "user-" + crypto.randomUUID();
    const name = user.name || user.displayName || email.split("@")[0];
    const photo = user.photo || user.photoURL || "";
    const role = user.role || "resident";
    const status = user.status || "Verified";
    const timestamp = Date.now();

    const insertRes = await query(
      `
      INSERT INTO users (id, name, email, photo, role, status, timestamp)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `,
      [id, name, email, photo, role, status, timestamp]
    );

    sendEmail(email, {
      subject: "Welcome to Neighbourly",
      message: `Reliable Workers, Right at Your Doorstep. Thanks 🌼`,
    });

    res.send(formatUser(insertRes.rows[0]));
  } catch (err) {
    console.error("Save user error:", err);
    res.status(500).send({ error: err.message });
  }
});

// Update authenticated user profile
app.put("/user/profile", verifyToken, async (req, res) => {
  try {
    const email = req.user.email;
    const { displayName, photoURL } = req.body;

    const result = await query(
      `
      UPDATE users
      SET name = COALESCE($1, name),
          photo = COALESCE($2, photo),
          updated_at = NOW()
      WHERE email = $3
      RETURNING *
    `,
      [displayName, photoURL, email]
    );

    if (result.rows.length === 0) {
      return res.status(404).send({ message: "User not found" });
    }

    res.send({ success: true, user: formatUser(result.rows[0]) });
  } catch (err) {
    res.status(500).send({ message: "Error updating profile", error: err.message });
  }
});

// Get user info by email
app.get("/user/:email", async (req, res) => {
  try {
    const email = req.params.email;
    const result = await query("SELECT * FROM users WHERE email = $1", [email]);
    if (result.rows.length === 0) {
      return res.status(404).send({ message: "User not found" });
    }
    res.send(formatUser(result.rows[0]));
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Get all users (admin only)
app.get("/users", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const result = await query("SELECT * FROM users ORDER BY created_at DESC");
    const users = result.rows.map(formatUser);
    res.send(users);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Update user role & status
app.patch("/users/update/:email", async (req, res) => {
  try {
    const email = req.params.email;
    const { role, status } = req.body;

    const result = await query(
      `
      UPDATE users
      SET role = COALESCE($1, role),
          status = COALESCE($2, status),
          updated_at = NOW()
      WHERE email = $3
      RETURNING *
    `,
      [role, status, email]
    );

    if (result.rows.length === 0) {
      return res.status(404).send({ message: "User not found" });
    }

    res.send(formatUser(result.rows[0]));
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Delete user by ID
app.delete("/users/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const result = await query("DELETE FROM users WHERE id = $1 RETURNING *", [id]);
    res.send({
      deletedCount: result.rowCount,
      success: result.rowCount > 0,
    });
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// ==================== SERVICE APIs ====================

// Create a new service (worker only)
app.post("/service", verifyToken, verifyWorker, async (req, res) => {
  try {
    const serviceData = req.body;
    const id = "service-" + crypto.randomUUID();

    const result = await query(
      `
      INSERT INTO services (
        id, service_title, category, phone, address, sex, about_me,
        experience, additional_notes, skills, shift, availability_status,
        start_time, end_time, rate, worker
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING *
    `,
      [
        id,
        serviceData.service_title,
        serviceData.category,
        serviceData.phone,
        serviceData.address,
        serviceData.sex,
        serviceData.about_me,
        serviceData.experience,
        serviceData.additional_notes,
        serviceData.skills,
        serviceData.shift,
        serviceData.availability_status || "Available",
        serviceData.start_time,
        serviceData.end_time,
        Number(serviceData.rate) || 500,
        JSON.stringify(serviceData.worker || {}),
      ]
    );

    res.status(201).send({
      insertedId: id,
      acknowledged: true,
      service: formatService(result.rows[0]),
    });
  } catch (err) {
    console.error("Create service error:", err);
    res.status(500).send({ error: err.message });
  }
});

// Get all services (optional category filter)
app.get("/services", async (req, res) => {
  try {
    const category = req.query.category;
    let result;

    if (category && category !== "null" && category !== "undefined") {
      result = await query(
        "SELECT * FROM services WHERE LOWER(category) = LOWER($1) ORDER BY created_at DESC",
        [category]
      );
    } else {
      result = await query("SELECT * FROM services ORDER BY created_at DESC");
    }

    const services = result.rows.map(formatService);
    res.send(services);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Get single service by ID
app.get("/service/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const result = await query("SELECT * FROM services WHERE id = $1", [id]);
    if (result.rows.length === 0) {
      return res.status(404).send({ message: "Service not found" });
    }
    res.send(formatService(result.rows[0]));
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Get services for a specific worker
app.get("/my-listings/:email", verifyToken, verifyWorker, async (req, res) => {
  try {
    const email = req.params.email;
    const result = await query(
      "SELECT * FROM services WHERE worker->>'email' = $1 ORDER BY created_at DESC",
      [email]
    );
    const services = result.rows.map(formatService);
    res.send(services);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Delete a service
app.delete("/service/:id", verifyToken, verifyWorker, async (req, res) => {
  try {
    const id = req.params.id;
    const result = await query("DELETE FROM services WHERE id = $1 RETURNING *", [id]);
    res.send({
      deletedCount: result.rowCount,
      success: result.rowCount > 0,
    });
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Update a service
app.put("/service/update/:id", verifyToken, verifyWorker, async (req, res) => {
  try {
    const id = req.params.id;
    const serviceData = req.body;

    const result = await query(
      `
      UPDATE services SET
        service_title = COALESCE($1, service_title),
        category = COALESCE($2, category),
        phone = COALESCE($3, phone),
        address = COALESCE($4, address),
        sex = COALESCE($5, sex),
        about_me = COALESCE($6, about_me),
        experience = COALESCE($7, experience),
        additional_notes = COALESCE($8, additional_notes),
        skills = COALESCE($9, skills),
        shift = COALESCE($10, shift),
        availability_status = COALESCE($11, availability_status),
        start_time = COALESCE($12, start_time),
        end_time = COALESCE($13, end_time),
        rate = COALESCE($14, rate),
        updated_at = NOW()
      WHERE id = $15
      RETURNING *
    `,
      [
        serviceData.service_title,
        serviceData.category,
        serviceData.phone,
        serviceData.address,
        serviceData.sex,
        serviceData.about_me,
        serviceData.experience,
        serviceData.additional_notes,
        serviceData.skills,
        serviceData.shift,
        serviceData.availability_status,
        serviceData.start_time,
        serviceData.end_time,
        serviceData.rate ? Number(serviceData.rate) : null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).send({ message: "Service not found" });
    }

    res.send({
      modifiedCount: result.rowCount,
      service: formatService(result.rows[0]),
    });
  } catch (err) {
    console.error("Update service error:", err);
    res.status(500).send({ error: err.message });
  }
});

// ==================== BOOKING APIs ====================

// Save booked service
app.post("/booking", async (req, res) => {
  try {
    const bookingData = req.body;
    const id = "booking-" + crypto.randomUUID();

    const result = await query(
      `
      INSERT INTO bookings (id, resident, service, booking_date, status)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `,
      [
        id,
        JSON.stringify(bookingData.resident || {}),
        JSON.stringify(bookingData.service || {}),
        bookingData.bookingDate || new Date(),
        bookingData.status !== false,
      ]
    );

    // Send confirmation emails safely
    const residentEmail = bookingData?.resident?.email;
    const workerEmail = bookingData?.service?.worker?.email || bookingData?.worker?.email;
    const residentName = bookingData?.resident?.name || "Resident";

    if (residentEmail) {
      sendEmail(residentEmail, {
        subject: "Booking Successful",
        message: `You've successfully booked a service through Neighbourly. Worker is on the way toward your address. Thank You 🤝`,
      });
    }

    if (workerEmail) {
      sendEmail(workerEmail, {
        subject: "Yay! You are booked!",
        message: `Hurry Up! Get ready to go to ${residentName}'s address. 🥳`,
      });
    }

    res.status(201).send({
      insertedId: id,
      acknowledged: true,
      booking: formatBooking(result.rows[0]),
    });
  } catch (err) {
    console.error("Booking error:", err);
    res.status(500).send({ error: err.message });
  }
});

// Get all bookings for a resident
app.get("/my-bookings/:email", verifyToken, async (req, res) => {
  try {
    const email = req.params.email;
    const result = await query(
      "SELECT * FROM bookings WHERE resident->>'email' = $1 ORDER BY created_at DESC",
      [email]
    );
    const bookings = result.rows.map(formatBooking);
    res.send(bookings);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Manage bookings for a worker
app.get(
  "/manage-bookings/:email",
  verifyToken,
  verifyWorker,
  async (req, res) => {
    try {
      const email = req.params.email;
      const result = await query(
        "SELECT * FROM bookings WHERE service->'worker'->>'email' = $1 ORDER BY created_at DESC",
        [email]
      );
      const bookings = result.rows.map(formatBooking);
      res.send(bookings);
    } catch (err) {
      res.status(500).send({ error: err.message });
    }
  }
);

// Delete/cancel booking
app.delete("/booking/:id", verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    const result = await query("DELETE FROM bookings WHERE id = $1 RETURNING *", [id]);
    res.send({
      deletedCount: result.rowCount,
      success: result.rowCount > 0,
    });
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Root & Health check
app.get("/", (req, res) => {
  res.send({
    status: "ok",
    message: "Neighbourly PostgreSQL Server is running smoothly",
    timestamp: new Date().toISOString(),
  });
});

// Server Initialization
const startServer = async () => {
  try {
    await initDb();

    // Auto-seed if database is empty
    const checkUsers = await query("SELECT count(*) FROM users");
    if (parseInt(checkUsers.rows[0].count, 10) === 0) {
      console.log("No users found in database. Running initial seeder...");
      await seedDatabase();
    }

    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
