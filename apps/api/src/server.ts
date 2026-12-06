import { createServer } from "http";
import { createApp } from "./app";
import { env } from "./config/env";
import { initSocket } from "./lib/socket";

const app = createApp();
// Wrap the Express app in a native Node HTTP server so Socket.IO can share the port
const httpServer = createServer(app);

// Initialize Socket.IO
initSocket(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`🚀 API & WebSockets listening on http://localhost:${env.PORT}${env.API_BASE_PATH}`);
});