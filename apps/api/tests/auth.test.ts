import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const app = createApp();
const prisma = new PrismaClient();

// Helper to extract tokens for subsequent tests
let superAdminToken: string;
let ayatAdminToken: string;
let ayatResidentToken: string;

// IDs from seed data (we'll fetch them dynamically to avoid hardcoding)
let ayatCondoId: string;
let summitCondoId: string;
let ayatPendingResidentId: string;

// The fixture resident used by A1-2, A1-3 and A1-9. Reset in beforeAll so the
// suite is deterministic regardless of what a previous run left behind.
const PENDING_RESIDENT_PHONE = "+251911000102";
const PENDING_RESIDENT_PASSWORD = "Resident123!";

beforeAll(async () => {
  const ayatCondo = await prisma.condo.findUnique({ where: { code: "CND-AYT-4821" } });
  const summitCondo = await prisma.condo.findUnique({ where: { code: "CND-SMT-7700" } });
  ayatCondoId = ayatCondo!.id;
  summitCondoId = summitCondo!.id;

  // Force the fixture resident back to PENDING_ACTIVATION on every run.
  // Without this, A1-2 fails on the second run because A1-3 already verified them.
  await prisma.user.updateMany({
    where: { phoneNumber: PENDING_RESIDENT_PHONE },
    data: { status: "PENDING_ACTIVATION", verifiedAt: null, verifiedById: null },
  });

  const pendingRes = await prisma.user.findFirst({
    where: { phoneNumber: PENDING_RESIDENT_PHONE },
  });
  ayatPendingResidentId = pendingRes!.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Feature 1: Authentication & Tenant Isolation (A1-1 to A1-9)", () => {
  // A1-1: Resident self-registers with a valid code
  it("A1-1: Should return 201 PENDING_ACTIVATION for valid registration", async () => {
    try {
      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          condoCode: "CND-AYT-4821",
          fullName: "New Test Resident",
          phoneNumber: "+251911999999",
          password: "Strong-Pass-1!",
          faydaId: "123456789012",
          unitId: (await prisma.unit.findFirst({ where: { condoId: ayatCondoId } }))!.id,
          frontIdUrl: "private/front.jpg",
          backIdUrl: "private/back.jpg",
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe("PENDING_ACTIVATION");
      expect(res.body.message).toContain("Await committee verification");
    } finally {
      // Always clean up — even if the assertion fails, so we don't poison the next run
      await prisma.user.deleteMany({ where: { phoneNumber: "+251911999999" } });
    }
  });

  // A1-2: Pending resident logs in
  it("A1-2: Should return 403 ACCOUNT_NOT_VERIFIED for pending resident", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .set("X-Client-App", "flutter-resident")
      .send({ phoneNumber: PENDING_RESIDENT_PHONE, password: PENDING_RESIDENT_PASSWORD });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("ACCOUNT_NOT_VERIFIED");
  });

  // A1-3: Committee verifies the resident; resident logs in
  it("A1-3: Should allow login after verification", async () => {
    // 1. Login as Ayat Admin
    const adminLogin = await request(app)
      .post("/api/v1/auth/login")
      .set("X-Client-App", "react-web")
      .send({ phoneNumber: "+251911000010", password: "Admin123!" });
    expect(adminLogin.status).toBe(200);
    ayatAdminToken = adminLogin.body.accessToken;

    // 2. Admin verifies the pending resident
    const verifyRes = await request(app)
      .post(`/api/v1/admin/residents/${ayatPendingResidentId}/verify`)
      .set("Authorization", `Bearer ${ayatAdminToken}`)
      .send({ decision: "VERIFY" });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.status).toBe("ACTIVE");

    // 3. Resident can now login on Flutter
    const res = await request(app)
      .post("/api/v1/auth/login")
      .set("X-Client-App", "flutter-resident")
      .send({ phoneNumber: PENDING_RESIDENT_PHONE, password: PENDING_RESIDENT_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user.roles).toContain("RESIDENT");
    expect(res.body.user.unit).toBeDefined();
  });

  // A1-4: Condo admin logs in on React
  it("A1-4: Should allow Condo Admin to login on react-web", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .set("X-Client-App", "react-web")
      .send({ phoneNumber: "+251911000010", password: "Admin123!" });

    expect(res.status).toBe(200);
    expect(res.body.user.roles).toContain("CONDO_ADMIN");
    expect(res.body.user.condo.name).toBe("Ayat Condominium");
  });

  // A1-5: Resident tries react-web
  it("A1-5: Should block resident from logging into react-web", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .set("X-Client-App", "react-web")
      .send({ phoneNumber: "+251911000101", password: "Resident123!" });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("ROLE_NOT_ALLOWED");
  });

  // A1-6: Ayat admin requests a Summit payment by ID (Tenant Isolation)
  it("A1-6: Should return 404 for cross-tenant access", async () => {
    // Trying to verify a Summit resident using the Ayat admin token
    const summitPendingRes = await prisma.user.findFirst({
      where: { condoId: summitCondoId, roles: { has: "RESIDENT" } },
    });

    const res = await request(app)
      .post(`/api/v1/admin/residents/${summitPendingRes!.id}/verify`)
      .set("Authorization", `Bearer ${ayatAdminToken}`)
      .send({ decision: "VERIFY" });

    // A1-6 rule: Cross-tenant should return 404 NOT_FOUND, never 403
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  // A1-8: Expired access token
  it("A1-8: Should return 401 TOKEN_EXPIRED (simulated)", async () => {
    // Manually generate a token that expired 1 hour ago
    const expiredToken = jwt.sign(
      { sub: "test", roles: ["RESIDENT"], condoId: ayatCondoId, unitId: null },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: "-1h" }
    );

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("TOKEN_EXPIRED");
  });

  // A1-9: Refresh token reused after rotation
  it("A1-9: Should revoke all sessions if a revoked refresh token is reused", async () => {
    // 1. Login to get a fresh refresh token
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .set("X-Client-App", "flutter-resident")
      .send({ phoneNumber: PENDING_RESIDENT_PHONE, password: PENDING_RESIDENT_PASSWORD });
    const oldRefresh = loginRes.body.refreshToken;

    // 2. Use the refresh token (this rotates it, old one becomes revoked)
    const refreshRes = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: oldRefresh });
    expect(refreshRes.status).toBe(200);

    // 3. Try to reuse the OLD refresh token (this is a security violation)
    const reuseRes = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: oldRefresh });

    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.error.message).toContain("reuse detected");
  });
});