// apps/api/src/lib/__test-admin-login.ts
import request from "supertest";
import { createApp } from "../app";
import jwt from "jsonwebtoken";

async function main() {
  const app = createApp();
  const res = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Client-App", "react-web")
    .send({ phoneNumber: "+251911000010", password: "Admin123!" });
  
  console.log("Status:", res.status);
  console.log("Body:", res.body);
  
  if (res.body.accessToken) {
    const decoded = jwt.decode(res.body.accessToken);
    console.log("Decoded Token:", decoded);
  }
}

main();