import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { PrismaClient } from "@prisma/client";
import { io as ClientIO, Socket } from "socket.io-client";
import { createServer } from "http";
import jwt from "jsonwebtoken";
import { env } from "../src/config/env";

const app = createApp();
const prisma = new PrismaClient();

let adminToken: string;
let residentToken: string;
let condoId: string;
let createdAnnouncementId: string;
let testServer: any;
let testServerPort: number;
let socketClient: Socket;

beforeAll(async () => {
  const condo = await prisma.condo.findUnique({ where: { code: "CND-AYT-4821" } });
  condoId = condo!.id;

  // Clean up any announcements from previous test runs
  await prisma.announcement.deleteMany({ where: { condoId } });

  // Logins
  const adm = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Client-App", "react-web")
    .send({ phoneNumber: "+251911000010", password: "Admin123!" });
  adminToken = adm.body.accessToken;

  const res = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Client-App", "flutter-resident")
    .send({ phoneNumber: "+251911000101", password: "Resident123!" });
  residentToken = res.body.accessToken;
});

afterAll(async () => {
  if (socketClient) socketClient.disconnect();
  if (testServer) await new Promise<void>((resolve) => testServer.close(() => resolve()));
  await prisma.$disconnect();
});

describe("Feature 3: AI Announcements & Trilingual", () => {
  
  it("Should create an announcement and trigger AI + Socket.IO broadcast", async () => {
    // 1. Start the test socket server on a random port
    testServer = createServer(app);
    testServerPort = await new Promise<number>((resolve) => {
      testServer.listen(0, () => resolve(testServer.address().port));
    });
    const port = testServerPort;

    // 2. Create a Socket.IO client and authenticate
    const token = jwt.sign(
      { sub: "resident-1", roles: ["RESIDENT"], condoId, unitId: null },
      env.JWT_ACCESS_SECRET,
      { expiresIn: "1h" }
    );

    const socketPromise = new Promise<Socket>((resolve, reject) => {
      socketClient = ClientIO(`http://localhost:${port}`, {
        path: "/socket.io",
        auth: { token },
      });
      socketClient.on("connect", () => resolve(socketClient));
      socketClient.on("connect_error", (err) => reject(err));
    });

    // Initialize socket server in the app
    const { initSocket } = await import("../src/lib/socket");
    initSocket(testServer);

    await socketPromise;

    // 3. Listen for the broadcast
    const announcementPromise = new Promise<any>((resolve) => {
      socketClient.on("announcement:published", (data) => resolve(data));
    });

    // 4. Admin creates the announcement (Amharic)
    const res = await request(app)
      .post("/api/v1/announcements")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        type: "GENERAL",
        originalLang: "AM",
        title: "የውሃ መቆራረጥ",
        body: "እሮብ ከጠዋቱ 8:00 እስከ 14:00 ውሃ ይቆራረጣል።",
      });

    expect(res.status).toBe(201);
    expect(res.body.aiStatus).toBe("OK");
    createdAnnouncementId = res.body.id;

    // 5. Verify the Socket.IO event fired
    const socketData = await Promise.race([
      announcementPromise,
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error("Socket timeout")), 2000)),
    ]);

    expect(socketData.id).toBe(createdAnnouncementId);
    expect(socketData.type).toBe("GENERAL");
  });

  it("Should respect the Accept-Language header (OM)", async () => {
    const res = await request(app)
      .get("/api/v1/announcements")
      .set("Authorization", `Bearer ${residentToken}`)
      .set("Accept-Language", "OM");

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    
    const ann = res.body[0];
    expect(ann.language).toBe("OM");
    expect(ann.fallbackUsed).toBe(false); // Because the mock generates OM
    expect(ann.title).toContain("MOCK OM"); // Since we're in mock mode
  });

  it("Should fall back to originalLang if Accept-Language isn't available", async () => {
    // Temporarily remove the OM fields from the DB to force a fallback
    await prisma.announcement.update({
      where: { id: createdAnnouncementId },
      data: { titleOm: null, bodyOm: null },
    });

    const res = await request(app)
      .get("/api/v1/announcements")
      .set("Authorization", `Bearer ${residentToken}`)
      .set("Accept-Language", "OM");

    expect(res.status).toBe(200);
    const ann = res.body[0];
    expect(ann.language).toBe("AM"); // Fell back to original
    expect(ann.fallbackUsed).toBe(true);
    expect(ann.title).toBe("የውሃ መቆራረጥ");
  });

});