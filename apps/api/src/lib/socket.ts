import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { verifyAccessToken } from "./jwt";

let io: Server | null = null;

// In-memory presence: condoId -> Map<userId, Set<socketId>>
const presence = new Map<string, Map<string, Set<string>>>();

function addPresence(condoId: string, userId: string, socketId: string) {
  if (!presence.has(condoId)) presence.set(condoId, new Map());
  const condoMap = presence.get(condoId)!;
  if (!condoMap.has(userId)) condoMap.set(userId, new Set());
  condoMap.get(userId)!.add(socketId);
}

function removePresence(condoId: string, userId: string, socketId: string) {
  const condoMap = presence.get(condoId);
  if (!condoMap) return;
  const sockets = condoMap.get(userId);
  if (!sockets) return;
  sockets.delete(socketId);
  if (sockets.size === 0) condoMap.delete(userId);
}

function getOnlineUsers(condoId: string): string[] {
  const condoMap = presence.get(condoId);
  if (!condoMap) return [];
  return Array.from(condoMap.keys());
}

export function initSocket(httpServer: HttpServer) {
  io = new Server(httpServer, {
    path: "/socket.io",
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("Authentication error: No token provided"));
    try {
      const payload = verifyAccessToken(token);
      (socket as any).user = {
        id: payload.sub,
        roles: payload.roles,
        condoId: payload.condoId,
      };
      next();
    } catch {
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = (socket as any).user as {
      id: string;
      roles: string[];
      condoId: string | null;
    };

    if (user.condoId) {
      socket.join(`condo:${user.condoId}`);
      addPresence(user.condoId, user.id, socket.id);

      // Broadcast updated presence to condo
      io!.to(`condo:${user.condoId}`).emit("chat:presence", {
        userIds: getOnlineUsers(user.condoId),
      });
    }

    socket.join(`user:${user.id}`);

    // Typing indicator relay
    socket.on("chat:typing", (payload: { typing: boolean }) => {
      if (!user.condoId) return;
      socket.to(`condo:${user.condoId}`).emit("chat:typing", {
        userId: user.id,
        typing: !!payload?.typing,
      });
    });

    socket.on("disconnect", () => {
      if (user.condoId) {
        removePresence(user.condoId, user.id, socket.id);
        io!.to(`condo:${user.condoId}`).emit("chat:presence", {
          userIds: getOnlineUsers(user.condoId),
        });
      }
    });
  });

  return io;
}

export function emitToCondo(condoId: string, event: string, payload: any) {
  if (!io) {
    console.warn("Socket.IO not initialized yet");
    return;
  }
  io.to(`condo:${condoId}`).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: any) {
  if (!io) {
    console.warn("Socket.IO not initialized yet");
    return;
  }
  io.to(`user:${userId}`).emit(event, payload);
}

export function getPresence(condoId: string): string[] {
  return getOnlineUsers(condoId);
}