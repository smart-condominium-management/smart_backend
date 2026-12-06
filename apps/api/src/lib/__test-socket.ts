import { io as ClientIO } from "socket.io-client";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

async function main() {
  // 1. Generate a token for the Ayat resident
  const token = jwt.sign(
    { sub: "test-user-123", roles: ["RESIDENT"], condoId: "ayat-condo-123", unitId: null },
    env.JWT_ACCESS_SECRET,
    { expiresIn: "1h" }
  );

  // 2. Connect to the local Socket.IO server
  const socket = ClientIO("http://localhost:4000", {
    path: "/socket.io",
    auth: { token },
  });

  socket.on("connect", () => {
    console.log("✅ Socket connected successfully! ID:", socket.id);
    
    // 3. Listen for a test event
    socket.on("test:event", (data) => {
      console.log("✅ Received test event:", data);
      socket.disconnect();
      process.exit(0);
    });
  });

  socket.on("connect_error", (err) => {
    console.error("❌ Connection error:", err.message);
    process.exit(1);
  });
}

main();