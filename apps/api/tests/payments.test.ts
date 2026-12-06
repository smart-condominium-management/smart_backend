import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { PrismaClient } from "@prisma/client";

const app = createApp();
const prisma = new PrismaClient();

let ayatAdminToken: string;
let summitAdminToken: string;
let residentToken: string;
let residentUserId: string;
let ayatCondoId: string;

beforeAll(async () => {
  // 1. Fetch IDs
  const ayatCondo = await prisma.condo.findUnique({ where: { code: "CND-AYT-4821" } });
  ayatCondoId = ayatCondo!.id;
  
  const resident = await prisma.user.findFirst({ where: { phoneNumber: "+251911000101" } });
  residentUserId = resident!.id;

  // 2. Reset Financial State (Crucial for deterministic runs)
  // Delete any payments created by previous test runs
  await prisma.payment.deleteMany({ where: { condoId: ayatCondoId } });
  // Reset all charges back to OPEN and 0 paid amount
  await prisma.charge.updateMany({
    where: { userId: residentUserId },
    data: { status: "OPEN", paidAmount: "0.00" },
  });

  // 3. Log in to get tokens
  const ayAdmin = await request(app).post("/api/v1/auth/login").set("X-Client-App", "react-web").send({ phoneNumber: "+251911000010", password: "Admin123!" });
  ayatAdminToken = ayAdmin.body.accessToken;

  const sumAdmin = await request(app).post("/api/v1/auth/login").set("X-Client-App", "react-web").send({ phoneNumber: "+251911000020", password: "Admin123!" });
  summitAdminToken = sumAdmin.body.accessToken;

  const resLogin = await request(app).post("/api/v1/auth/login").set("X-Client-App", "flutter-resident").send({ phoneNumber: "+251911000101", password: "Resident123!" });
  residentToken = resLogin.body.accessToken;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Feature 2: Charges, Payments, Approval & Isolation", () => {
  
  // A2-1: Read Balance
  it("A2-1: Resident can view their outstanding balance and treasury account", async () => {
    const res = await request(app)
      .get("/api/v1/residents/me/balance")
      .set("Authorization", `Bearer ${residentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.currency).toBe("ETB");
    expect(res.body.outstandingBalance).toBe("1500.00");
    expect(res.body.treasuryAccount.bankName).toBe("CBE");
    expect(res.body.openCharges).toHaveLength(2); // Guard fee + Service charge
  });

  let paymentId: string;

  // A2-2: Submit Payment
  it("A2-2: Resident can submit a payment", async () => {
    const res = await request(app)
      .post("/api/v1/payments")
      .set("Authorization", `Bearer ${residentToken}`)
      .send({
        referenceNumber: "FT26330TEST1",
        amount: "1500.00",
        method: "CBE"
      });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("PENDING");
    expect(res.body.amount).toBe("1500.00");
    paymentId = res.body.id; // save for approval
  });

  // A2-3: Validation - Amount too high
  it("A2-3: Should reject payment if amount exceeds outstanding balance", async () => {
    const res = await request(app)
      .post("/api/v1/payments")
      .set("Authorization", `Bearer ${residentToken}`)
      .send({
        referenceNumber: "FT26330TEST2",
        amount: "2000.00", // Balance is only 1500
        method: "CBE"
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  // A2-4: Validation - Duplicate Reference
  it("A2-4: Should reject duplicate reference numbers in the same condo", async () => {
    const res = await request(app)
      .post("/api/v1/payments")
      .set("Authorization", `Bearer ${residentToken}`)
      .send({
        referenceNumber: "FT26330TEST1", // Duplicate of A2-2
        amount: "100.00",
        method: "CBE"
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("DUPLICATE_REFERENCE");
  });

  // A2-5: Admin Approval & FIFO Logic
  it("A2-5: Admin approves payment, system allocates oldest charges first (FIFO)", async () => {
    const res = await request(app)
      .post(`/api/v1/admin/payments/${paymentId}/approve`)
      .set("Authorization", `Bearer ${ayatAdminToken}`)
      .send();

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("APPROVED");
    
    // Check allocations (oldest charge first = Guard Fee, then Service Charge)
    expect(res.body.allocations).toHaveLength(2);
    expect(res.body.allocations[0].amount).toBe("500.00");
    expect(res.body.allocations[1].amount).toBe("1000.00");
    expect(res.body.remainingBalance).toBe("0.00");
  });

  // A2-6: State Guard - Cannot approve twice
  it("A2-6: Admin cannot approve an already approved payment", async () => {
    const res = await request(app)
      .post(`/api/v1/admin/payments/${paymentId}/approve`)
      .set("Authorization", `Bearer ${ayatAdminToken}`)
      .send();

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INVALID_STATE");
  });

  // A2-7: Tenant Isolation - Cross-condo approval
  it("A2-7: Summit admin cannot approve Ayat payments", async () => {
    // Create a new pending payment in Ayat
    const payRes = await request(app)
      .post("/api/v1/payments")
      .set("Authorization", `Bearer ${residentToken}`)
      .send({ referenceNumber: "FT26330ISOLATE", amount: "100.00", method: "CBE" });
    
    const ayPayId = payRes.body.id;

    // Try to approve it using the Summit Admin
    const res = await request(app)
      .post(`/api/v1/admin/payments/${ayPayId}/approve`)
      .set("Authorization", `Bearer ${summitAdminToken}`)
      .send();

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

});