import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { PrismaClient } from "@prisma/client";

const app = createApp();
const prisma = new PrismaClient();

let residentToken: string;
let ayatAdminToken: string;
let summitAdminToken: string;
let reportId: string;
let condoId: string;

beforeAll(async () => {
  const condo = await prisma.condo.findUnique({ where: { code: "CND-AYT-4821" } });
  if (!condo) throw new Error("Condo not found — did seed run?");
  condoId = condo.id;

  await prisma.report.deleteMany({ where: { condoId } });

  const res = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Client-App", "flutter-resident")
    .send({ phoneNumber: "+251911000101", password: "Resident123!" });
  if (!res.body.accessToken) {
    console.error("❌ Resident login failed:", res.status, res.body);
    throw new Error("Cannot proceed without resident token");
  }
  residentToken = res.body.accessToken;

  const adm = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Client-App", "react-web")
    .send({ phoneNumber: "+251911000010", password: "Admin123!" });
  if (!adm.body.accessToken) {
    console.error("❌ Ayat admin login failed:", adm.status, adm.body);
    throw new Error("Cannot proceed without Ayat admin token");
  }
  ayatAdminToken = adm.body.accessToken;

  const sum = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Client-App", "react-web")
    .send({ phoneNumber: "+251911000020", password: "Admin123!" });
  if (!sum.body.accessToken) {
    console.error("❌ Summit admin login failed:", sum.status, sum.body);
    throw new Error("Cannot proceed without Summit admin token");
  }
  summitAdminToken = sum.body.accessToken;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Feature 4: Maintenance Reports & AI Triage", () => {

  it("Should create a report with a file upload and trigger AI triage", async () => {
    const fakeImageBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    );

    const res = await request(app)
      .post("/api/v1/reports")
      .set("Authorization", `Bearer ${residentToken}`)
      .set("X-Client-App", "flutter-resident")     // ← ADDED
      .field("title", "Water leak under sink")
      .field("description", "There is water leaking under the kitchen sink.")
      .field("originalLang", "EN")
      .attach("file", fakeImageBuffer, "test-leak.png");

    if (res.status !== 201) console.log("REPORT CREATE FAILED:", res.status, res.body);
    expect(res.status).toBe(201);
    expect(res.body.title).toBe("Water leak under sink");
    expect(res.body.category).toBe("PLUMBING");
    expect(res.body.priority).toBe("HIGH");
    expect(res.body.aiStatus).toBe("OK");
    expect(res.body.photoUrl).toContain("/api/v1/files/");

    reportId = res.body.id;
  });

  it("Admin should see the report in their condo list", async () => {
    const res = await request(app)
      .get("/api/v1/admin/reports")
      .set("Authorization", `Bearer ${ayatAdminToken}`)
      .set("X-Client-App", "react-web");            // ← ADDED

    if (res.status !== 200) console.log("ADMIN LIST FAILED:", res.status, res.body);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    const report = res.body.find((r: any) => r.id === reportId);
    expect(report).toBeDefined();
    expect(report.reporter.fullName).toBe("Ayat Resident One");
  });

  it("Admin should be able to update the report status", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/reports/${reportId}`)
      .set("Authorization", `Bearer ${ayatAdminToken}`)
      .set("X-Client-App", "react-web")             // ← ADDED
      .send({ status: "IN_PROGRESS", resolutionNotes: "Plumber dispatched to unit 101." });

    if (res.status !== 200) console.log("ADMIN UPDATE FAILED:", res.status, res.body);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("IN_PROGRESS");
    expect(res.body.resolutionNotes).toBe("Plumber dispatched to unit 101.");
  });

  it("Summit admin should get 404 when trying to update an Ayat report (Tenant Isolation)", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/reports/${reportId}`)
      .set("Authorization", `Bearer ${summitAdminToken}`)
      .set("X-Client-App", "react-web")             // ← ADDED
      .send({ status: "RESOLVED" });

    if (res.status !== 404) console.log("TENANT ISOLATION FAILED:", res.status, res.body);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

});