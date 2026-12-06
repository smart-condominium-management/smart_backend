import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { PrismaClient } from "@prisma/client";

const app = createApp();
const prisma = new PrismaClient();

let residentToken: string;
let adminToken: string;
let residentId: string;
let condoId: string;
let paymentId: string;

beforeAll(async () => {
  const resident = await prisma.user.findFirst({ where: { phoneNumber: "+251911000101" } });
  if (!resident) throw new Error("Resident not found — did seed run?");
  residentId = resident.id;
  condoId = resident.condoId!;

  await prisma.paymentAllocation.deleteMany({ where: { charge: { userId: residentId } } });
  await prisma.payment.deleteMany({ where: { userId: residentId } });
  await prisma.ledgerEntry.deleteMany({ where: { condoId } });
  await prisma.charge.updateMany({
    where: { userId: residentId },
    data: { paidAmount: 0, status: "OPEN" },
  });

  const resLogin = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Client-App", "flutter-resident")
    .send({ phoneNumber: "+251911000101", password: "Resident123!" });
  if (!resLogin.body.accessToken) {
    console.error("❌ Resident login failed:", resLogin.status, resLogin.body);
    throw new Error("Cannot proceed without resident token");
  }
  residentToken = resLogin.body.accessToken;

  const admLogin = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Client-App", "react-web")
    .send({ phoneNumber: "+251911000010", password: "Admin123!" });
  if (!admLogin.body.accessToken) {
    console.error("❌ Admin login failed:", admLogin.status, admLogin.body);
    throw new Error("Cannot proceed without admin token");
  }
  adminToken = admLogin.body.accessToken;
});

describe("Feature 2: Financial Flow (Payments, FIFO, Ledger)", () => {
  
  it("Should fetch the correct initial balance", async () => {
    const res = await request(app)
      .get("/api/v1/residents/me/balance")
      .set("Authorization", `Bearer ${residentToken}`)
      .set("X-Client-App", "flutter-resident");

    expect(res.status).toBe(200);
    expect(res.body.outstandingBalance).toBe("1500.00");
    expect(res.body.openCharges.length).toBe(2);
  });

  it("Should create a pending payment", async () => {
    const res = await request(app)
      .post("/api/v1/payments")
      .set("Authorization", `Bearer ${residentToken}`)
      .set("X-Client-App", "flutter-resident")
      .set("Idempotency-Key", "test-idem-key-123")
      .send({
        referenceNumber: "TEST-REF-001",
        amount: "1500.00",
        method: "CBE",
      });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("PENDING");
    paymentId = res.body.id;
  });

  it("Should approve the payment and allocate FIFO", async () => {
    const res = await request(app)
      .post(`/api/v1/admin/payments/${paymentId}/approve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .set("X-Client-App", "react-web");

    // 🔥 THE DEBUG LINE
    if (res.status !== 200) {
      console.log("APPROVE FAILED:", res.status, JSON.stringify(res.body, null, 2));
    }

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("APPROVED");
    expect(res.body.remainingBalance).toBe("0.00");
    
    expect(res.body.allocations.length).toBe(2);
    expect(res.body.allocations[0].amount).toBe("500.00");
    expect(res.body.allocations[1].amount).toBe("1000.00");
  });

  it("Should reflect 0.00 balance after approval", async () => {
    const res = await request(app)
      .get("/api/v1/residents/me/balance")
      .set("Authorization", `Bearer ${residentToken}`)
      .set("X-Client-App", "flutter-resident");

    expect(res.status).toBe(200);
    expect(res.body.outstandingBalance).toBe("0.00");
    expect(res.body.openCharges.length).toBe(0);
  });

  it("Should have written a balanced double-entry ledger", async () => {
    const ledgerEntries = await prisma.ledgerEntry.findMany({
      where: { paymentId },
    });

    expect(ledgerEntries.length).toBe(2); 

    const debitEntry = ledgerEntries.find(e => Number(e.debit) > 0);
    const creditEntry = ledgerEntries.find(e => Number(e.credit) > 0);

    expect(Number(debitEntry?.debit)).toBe(1500);
    expect(Number(creditEntry?.credit)).toBe(1500);
    
    expect(debitEntry?.account).toBe("TREASURY_CASH");
    expect(creditEntry?.account).toBe("RESIDENT_RECEIVABLE");
  });

});