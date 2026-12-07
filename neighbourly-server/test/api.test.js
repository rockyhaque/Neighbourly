const assert = require("assert");
const http = require("http");
const jwt = require("jsonwebtoken");
const app = require("../index");
const { pool, query } = require("../db");

// Simple HTTP request helper
function request(server, options, body = null) {
  return new Promise((resolve, reject) => {
    const port = server.address().port;
    const reqOptions = {
      hostname: "127.0.0.1",
      port,
      path: options.path,
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    };

    const req = http.request(reqOptions, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        let parsed = data;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          // keep as string
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: parsed,
        });
      });
    });

    req.on("error", reject);

    if (body) {
      req.write(typeof body === "string" ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runSeniorQASuite() {
  console.log("===============================================================");
  console.log("   NEIGHBOURLY SENIOR QA AUTOMATION TEST SUITE (EXHAUSTIVE)   ");
  console.log("===============================================================");

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[QA ENV] Test server active on http://127.0.0.1:${port}`);

  let adminToken = "";
  let residentToken = "";
  let workerToken = "";
  let residentRefreshToken = "";
  let createdServiceId = "";
  let createdBookingId = "";
  let tempUserId = "";

  let passedCount = 0;
  function pass(title) {
    passedCount++;
    console.log(`  ✓ [TEST ${passedCount}] ${title}`);
  }

  try {
    // -------------------------------------------------------------
    // SECTION 1: Health & Public APIs
    // -------------------------------------------------------------
    console.log("\n--- SECTION 1: System Health & Base Endpoints ---");
    const resHealth = await request(server, { path: "/" });
    assert.strictEqual(resHealth.status, 200);
    assert.strictEqual(resHealth.data.status, "ok");
    pass("GET / returns 200 OK with server health status");

    // -------------------------------------------------------------
    // SECTION 2: Authentication Negative Tests
    // -------------------------------------------------------------
    console.log("\n--- SECTION 2: Authentication Negative & Boundary Tests ---");

    // Login with empty payload
    const resEmptyLogin = await request(server, { path: "/auth/login", method: "POST" }, {});
    assert.strictEqual(resEmptyLogin.status, 400);
    pass("POST /auth/login rejects empty payload with 400 Bad Request");

    // Login with missing password
    const resMissingPass = await request(
      server,
      { path: "/auth/login", method: "POST" },
      { email: "admin@neighbourly.bd" }
    );
    assert.strictEqual(resMissingPass.status, 400);
    pass("POST /auth/login rejects missing password with 400 Bad Request");

    // Login with invalid password
    const resWrongPass = await request(
      server,
      { path: "/auth/login", method: "POST" },
      { email: "admin@neighbourly.bd", password: "WrongPassword!999" }
    );
    assert.strictEqual(resWrongPass.status, 401);
    pass("POST /auth/login rejects incorrect password with 401 Unauthorized");

    // Login with non-existent user
    const resGhostUser = await request(
      server,
      { path: "/auth/login", method: "POST" },
      { email: "ghost_user_99999@doesnotexist.com", password: "Password123!" }
    );
    assert.strictEqual(resGhostUser.status, 401);
    pass("POST /auth/login rejects non-existent email with 401 Unauthorized");

    // -------------------------------------------------------------
    // SECTION 3: Demo Logins & Token Issuance
    // -------------------------------------------------------------
    console.log("\n--- SECTION 3: Demo Logins & Token Issuance ---");

    // Admin login
    const resAdminLogin = await request(
      server,
      { path: "/auth/login", method: "POST" },
      { email: "admin@neighbourly.bd", password: "Admin@2025" }
    );
    assert.strictEqual(resAdminLogin.status, 200);
    assert.strictEqual(resAdminLogin.data.user.role, "admin");
    assert.ok(resAdminLogin.data.accessToken);
    assert.ok(resAdminLogin.data.refreshToken);
    adminToken = resAdminLogin.data.accessToken;
    pass("POST /auth/login successfully authenticates Admin (admin@neighbourly.bd)");

    // Worker login
    const resWorkerLogin = await request(
      server,
      { path: "/auth/login", method: "POST" },
      { email: "worker@neighbourly.bd", password: "Worker@2025" }
    );
    assert.strictEqual(resWorkerLogin.status, 200);
    assert.strictEqual(resWorkerLogin.data.user.role, "worker");
    workerToken = resWorkerLogin.data.accessToken;
    pass("POST /auth/login successfully authenticates Worker (worker@neighbourly.bd)");

    // Resident login
    const resResidentLogin = await request(
      server,
      { path: "/auth/login", method: "POST" },
      { email: "resident@neighbourly.bd", password: "Resident@2025" }
    );
    assert.strictEqual(resResidentLogin.status, 200);
    assert.strictEqual(resResidentLogin.data.user.role, "resident");
    residentToken = resResidentLogin.data.accessToken;
    residentRefreshToken = resResidentLogin.data.refreshToken;
    pass("POST /auth/login successfully authenticates Resident (resident@neighbourly.bd)");

    // -------------------------------------------------------------
    // SECTION 4: Registration Workflow
    // -------------------------------------------------------------
    console.log("\n--- SECTION 4: User Registration Validations ---");

    // Register with missing email
    const resRegNoEmail = await request(
      server,
      { path: "/auth/register", method: "POST" },
      { password: "ValidPassword123!" }
    );
    assert.strictEqual(resRegNoEmail.status, 400);
    pass("POST /auth/register rejects missing email with 400");

    // Register with duplicate email
    const resRegDup = await request(
      server,
      { path: "/auth/register", method: "POST" },
      { email: "admin@neighbourly.bd", password: "Admin@2025" }
    );
    assert.strictEqual(resRegDup.status, 400);
    pass("POST /auth/register rejects duplicate email registration with 400");

    // Valid registration
    const freshEmail = `qa_engineer_${Date.now()}@neighbourly.test`;
    const resRegValid = await request(
      server,
      { path: "/auth/register", method: "POST" },
      {
        name: "Senior QA Tester",
        email: freshEmail,
        password: "SecurePassword2026!",
        photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
        role: "resident",
      }
    );
    assert.strictEqual(resRegValid.status, 201);
    assert.strictEqual(resRegValid.data.user.email, freshEmail);
    assert.ok(resRegValid.data.user._id, "Formatted user must include _id");
    tempUserId = resRegValid.data.user.id;
    pass("POST /auth/register registers new user and returns JWT + user profile");

    // -------------------------------------------------------------
    // SECTION 5: JWT Token Security, Refresh & /auth/me
    // -------------------------------------------------------------
    console.log("\n--- SECTION 5: JWT Refresh & Token Verification ---");

    // Refresh without token
    const resNoRefresh = await request(server, { path: "/auth/refresh", method: "POST" }, {});
    assert.strictEqual(resNoRefresh.status, 401);
    pass("POST /auth/refresh rejects missing token with 401");

    // Refresh with tampered/invalid token
    const resBadRefresh = await request(
      server,
      { path: "/auth/refresh", method: "POST" },
      { refreshToken: "invalid.jwt.token.string" }
    );
    assert.strictEqual(resBadRefresh.status, 401);
    pass("POST /auth/refresh rejects tampered token with 401");

    // Refresh with valid token (rotation check)
    const resRefreshOk = await request(
      server,
      { path: "/auth/refresh", method: "POST" },
      { refreshToken: residentRefreshToken }
    );
    assert.strictEqual(resRefreshOk.status, 200);
    assert.ok(resRefreshOk.data.accessToken);
    assert.ok(resRefreshOk.data.refreshToken);
    assert.notStrictEqual(resRefreshOk.data.refreshToken, residentRefreshToken);
    residentToken = resRefreshOk.data.accessToken;
    residentRefreshToken = resRefreshOk.data.refreshToken;
    pass("POST /auth/refresh successfully issues new access token & rotates refresh token");

    // /auth/me with no header
    const resMeNoToken = await request(server, { path: "/auth/me" });
    assert.strictEqual(resMeNoToken.status, 401);
    pass("GET /auth/me rejects unauthenticated request with 401");

    // /auth/me with invalid Bearer
    const resMeBadBearer = await request(server, {
      path: "/auth/me",
      headers: { Authorization: "Bearer bogus-token-payload" },
    });
    assert.strictEqual(resMeBadBearer.status, 401);
    pass("GET /auth/me rejects malformed Bearer header with 401");

    // /auth/me with valid Bearer
    const resMeOk = await request(server, {
      path: "/auth/me",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(resMeOk.status, 200);
    assert.strictEqual(resMeOk.data.user.email, "admin@neighbourly.bd");
    pass("GET /auth/me successfully returns profile for authenticated token");

    // -------------------------------------------------------------
    // SECTION 6: Role-Based Access Control (RBAC)
    // -------------------------------------------------------------
    console.log("\n--- SECTION 6: Role-Based Access Control (RBAC) ---");

    // Resident attempts Admin endpoint /users
    const resRbacAdminBlock = await request(server, {
      path: "/users",
      headers: { Authorization: `Bearer ${residentToken}` },
    });
    assert.strictEqual(resRbacAdminBlock.status, 403);
    pass("RBAC Guard: Resident blocked from Admin GET /users with 403");

    // Worker attempts Admin endpoint /users
    const resRbacWorkerBlock = await request(server, {
      path: "/users",
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert.strictEqual(resRbacWorkerBlock.status, 403);
    pass("RBAC Guard: Worker blocked from Admin GET /users with 403");

    // Admin accesses Admin endpoint /users
    const resRbacAdminAllow = await request(server, {
      path: "/users",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(resRbacAdminAllow.status, 200);
    assert.ok(Array.isArray(resRbacAdminAllow.data));
    pass("RBAC Guard: Admin authorized for GET /users");

    // Resident attempts Worker endpoint POST /service
    const resRbacWorkerServiceBlock = await request(
      server,
      {
        path: "/service",
        method: "POST",
        headers: { Authorization: `Bearer ${residentToken}` },
      },
      { service_title: "Unauthorized Service" }
    );
    assert.strictEqual(resRbacWorkerServiceBlock.status, 403);
    pass("RBAC Guard: Resident blocked from Worker POST /service with 403");

    // -------------------------------------------------------------
    // SECTION 7: Service APIs & Category Queries
    // -------------------------------------------------------------
    console.log("\n--- SECTION 7: Service Lifecycle & Filtering ---");

    // Worker creates a service
    const servicePayload = {
      service_title: "QA Automated Emergency Plumbing",
      category: "Plumbing",
      phone: "+8801700998877",
      address: "QA Test Suite Lab",
      sex: "Male",
      about_me: "Experienced QA test plumber",
      experience: "10 Years",
      additional_notes: "Available for round the clock QA",
      skills: "Leak fixing, drain cleaning",
      shift: "Morning",
      availability_status: "Available",
      start_time: "08:00",
      end_time: "16:00",
      rate: 650,
      worker: {
        name: "Rahim Uddin",
        email: "worker@neighbourly.bd",
        role: "worker",
      },
    };

    const resCreateService = await request(
      server,
      {
        path: "/service",
        method: "POST",
        headers: { Authorization: `Bearer ${workerToken}` },
      },
      servicePayload
    );
    assert.strictEqual(resCreateService.status, 201);
    createdServiceId = resCreateService.data.insertedId;
    assert.ok(createdServiceId);
    pass("POST /service allows Worker to publish new service");

    // Query single service
    const resGetSingle = await request(server, { path: `/service/${createdServiceId}` });
    assert.strictEqual(resGetSingle.status, 200);
    assert.strictEqual(resGetSingle.data.service_title, servicePayload.service_title);
    assert.strictEqual(resGetSingle.data._id, createdServiceId);
    pass("GET /service/:id retrieves created service with matching _id");

    // Query non-existent service ID
    const resGetGhostService = await request(server, { path: "/service/non-existent-service-id" });
    assert.strictEqual(resGetGhostService.status, 404);
    pass("GET /service/:id returns 404 for non-existent service ID");

    // Category filter: Plumbing
    const resFilterPlumbing = await request(server, { path: "/services?category=Plumbing" });
    assert.strictEqual(resFilterPlumbing.status, 200);
    assert.ok(resFilterPlumbing.data.length > 0);
    assert.ok(resFilterPlumbing.data.every((s) => s.category.toLowerCase() === "plumbing"));
    pass("GET /services?category=Plumbing returns only Plumbing services");

    // Category filter: non-existent category
    const resFilterUnknown = await request(server, { path: "/services?category=UnknownSpaceCraft" });
    assert.strictEqual(resFilterUnknown.status, 200);
    assert.strictEqual(resFilterUnknown.data.length, 0);
    pass("GET /services?category=UnknownCategory returns empty list []");

    // Category filter: null string
    const resFilterNull = await request(server, { path: "/services?category=null" });
    assert.strictEqual(resFilterNull.status, 200);
    assert.ok(resFilterNull.data.length >= 6);
    pass("GET /services?category=null safely returns all listings");

    // Worker listing query
    const resWorkerListings = await request(server, {
      path: "/my-listings/worker@neighbourly.bd",
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert.strictEqual(resWorkerListings.status, 200);
    assert.ok(resWorkerListings.data.some((s) => s.id === createdServiceId));
    pass("GET /my-listings/:email returns services created by that worker");

    // Worker updates service
    const resUpdateService = await request(
      server,
      {
        path: `/service/update/${createdServiceId}`,
        method: "PUT",
        headers: { Authorization: `Bearer ${workerToken}` },
      },
      { rate: 700, availability_status: "Booked" }
    );
    assert.strictEqual(resUpdateService.status, 200);
    assert.strictEqual(resUpdateService.data.service.rate, 700);
    assert.strictEqual(resUpdateService.data.service.availability_status, "Booked");
    pass("PUT /service/update/:id updates rate and availability");

    // Update non-existent service
    const resUpdateGhost = await request(
      server,
      {
        path: "/service/update/ghost-service-id",
        method: "PUT",
        headers: { Authorization: `Bearer ${workerToken}` },
      },
      { rate: 999 }
    );
    assert.strictEqual(resUpdateGhost.status, 404);
    pass("PUT /service/update/:id returns 404 for non-existent service");

    // -------------------------------------------------------------
    // SECTION 8: Booking APIs
    // -------------------------------------------------------------
    console.log("\n--- SECTION 8: Resident Booking Lifecycle ---");

    const bookingPayload = {
      resident: {
        name: "Sadia Rahman",
        email: "resident@neighbourly.bd",
        phone: "+8801700112233",
        address: "Banani, Dhaka",
      },
      service: {
        _id: createdServiceId,
        id: createdServiceId,
        service_title: "QA Automated Emergency Plumbing",
        category: "Plumbing",
        rate: 700,
        worker: {
          name: "Rahim Uddin",
          email: "worker@neighbourly.bd",
        },
      },
      bookingDate: new Date(),
      status: true,
    };

    const resCreateBooking = await request(
      server,
      { path: "/booking", method: "POST" },
      bookingPayload
    );
    assert.strictEqual(resCreateBooking.status, 201);
    createdBookingId = resCreateBooking.data.insertedId;
    assert.ok(createdBookingId);
    pass("POST /booking successfully books service for Resident");

    // Resident retrieves their bookings
    const resMyBookings = await request(server, {
      path: "/my-bookings/resident@neighbourly.bd",
      headers: { Authorization: `Bearer ${residentToken}` },
    });
    assert.strictEqual(resMyBookings.status, 200);
    assert.ok(resMyBookings.data.some((b) => b.id === createdBookingId));
    pass("GET /my-bookings/:email lists active bookings for resident");

    // Worker retrieves bookings assigned to them
    const resWorkerBookings = await request(server, {
      path: "/manage-bookings/worker@neighbourly.bd",
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert.strictEqual(resWorkerBookings.status, 200);
    assert.ok(resWorkerBookings.data.some((b) => b.id === createdBookingId));
    pass("GET /manage-bookings/:email lists incoming bookings for worker");

    // Cancel booking
    const resCancelBooking = await request(server, {
      path: `/booking/${createdBookingId}`,
      method: "DELETE",
      headers: { Authorization: `Bearer ${residentToken}` },
    });
    assert.strictEqual(resCancelBooking.status, 200);
    assert.strictEqual(resCancelBooking.data.success, true);
    pass("DELETE /booking/:id cancels and removes booking");

    // Delete service
    const resDeleteService = await request(server, {
      path: `/service/${createdServiceId}`,
      method: "DELETE",
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert.strictEqual(resDeleteService.status, 200);
    assert.strictEqual(resDeleteService.data.success, true);
    pass("DELETE /service/:id removes service from database");

    // -------------------------------------------------------------
    // SECTION 9: User Profile, Role Updating & Cleanup
    // -------------------------------------------------------------
    console.log("\n--- SECTION 9: User Management & Profile Updates ---");

    // Query user by email
    const resGetUser = await request(server, { path: "/user/admin@neighbourly.bd" });
    assert.strictEqual(resGetUser.status, 200);
    assert.strictEqual(resGetUser.data.email, "admin@neighbourly.bd");
    pass("GET /user/:email returns user information");

    // Query unknown user email
    const resGetUnknownUser = await request(server, {
      path: "/user/unknown_email_404@neighbourly.bd",
    });
    assert.strictEqual(resGetUnknownUser.status, 404);
    pass("GET /user/:email returns 404 for unknown email");

    // Update authenticated profile
    const resUpdateProfile = await request(
      server,
      {
        path: "/user/profile",
        method: "PUT",
        headers: { Authorization: `Bearer ${adminToken}` },
      },
      { displayName: "Updated Administrator Name" }
    );
    assert.strictEqual(resUpdateProfile.status, 200);
    assert.strictEqual(resUpdateProfile.data.user.displayName, "Updated Administrator Name");
    pass("PUT /user/profile successfully updates user displayName");

    // Update role / status
    const resPatchUser = await request(
      server,
      {
        path: `/users/update/${freshEmail}`,
        method: "PATCH",
        headers: { Authorization: `Bearer ${adminToken}` },
      },
      { role: "worker", status: "Verified" }
    );
    assert.strictEqual(resPatchUser.status, 200);
    assert.strictEqual(resPatchUser.data.role, "worker");
    pass("PATCH /users/update/:email updates user role to worker");

    // Delete temporary user
    const resDelUser = await request(server, {
      path: `/users/${tempUserId}`,
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(resDelUser.status, 200);
    assert.strictEqual(resDelUser.data.success, true);
    pass("DELETE /users/:id successfully removes temporary user");

    // -------------------------------------------------------------
    // SECTION 10: Session Invalidation & Logout
    // -------------------------------------------------------------
    console.log("\n--- SECTION 10: Session Invalidation & Token Revocation ---");

    const resLogout = await request(
      server,
      {
        path: "/auth/logout",
        method: "POST",
      },
      { refreshToken: residentRefreshToken }
    );
    assert.strictEqual(resLogout.status, 200);
    assert.strictEqual(resLogout.data.success, true);
    pass("POST /auth/logout clears user refresh token from database and invalidates session");

    // Attempt to use revoked refresh token
    const resRevokedRefresh = await request(
      server,
      { path: "/auth/refresh", method: "POST" },
      { refreshToken: residentRefreshToken }
    );
    assert.strictEqual(resRevokedRefresh.status, 403);
    pass("Security Verification: Revoked refresh token is rejected with 403 Forbidden");

    console.log("\n===============================================================");
    console.log(`   ALL ${passedCount} SENIOR QA TEST CASES PASSED FLAWLESSLY! 100%   `);
    console.log("===============================================================");
  } finally {
    server.close();
    await pool.end();
  }
}

runSeniorQASuite().catch((err) => {
  console.error("\n❌ SENIOR QA TEST SUITE FAILURE:", err);
  process.exit(1);
});
