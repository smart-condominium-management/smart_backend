import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { verifyAccessToken } from "./jwt";

let io: Server | null = null;

export function initSocket(httpServer: HttpServer) {
  io = new Server(httpServer, {
    path: "/socket.io",
    cors: {
      origin: "*", // For prototype. Lock this down in production.
      methods: ["GET", "POST"],
    },
  });

  // Middleware: Authenticate socket connections using JWT
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error: No token provided"));
    }

    try {
      const payload = verifyAccessToken(token);
      // Attach user data to the socket
      (socket as any).user = {
        id: payload.sub,
        roles: payload.roles,
        condoId: payload.condoId,
      };
      next();
    } catch (err) {
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = (socket as any).user;
    
    // Every user joins a room based on their condo ID
    if (user.condoId) {
      socket.join(`condo:${user.condoId}`);
    }
    
    // Every user joins a personal room (for direct notifications)
    socket.join(`user:${user.id}`);

    console.log(`🔌 Socket connected: User ${user.id} (Condo: ${user.condoId})`);

    socket.on("disconnect", () => {
      console.log(`🔌 Socket disconnected: User ${user.id}`);
    });
  });

  return io;
}

/**
 * Emit an event to all users in a specific condominium.
 * Used for announcements, building-wide alerts, etc.
 */
export function emitToCondo(condoId: string, event: string, payload: any) {
  if (!io) {
    console.warn("Socket.IO not initialized yet");
    return;
  }
  io.to(`condo:${condoId}`).emit(event, payload);
}

/**
 * Emit an event to a specific user.
 * Used for payment approvals, personal messages, etc.
 */
export function emitToUser(userId: string, event: string, payload: any) {
  if (!io) {
    console.warn("Socket.IO not initialized yet");
    return;
  }
  io.to(`user:${userId}`).emit(event, payload);
}