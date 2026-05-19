import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { verifyAccessToken } from "./auth";
import { config } from "../config";

export type RealtimeEvent = {
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

let io: Server | undefined;

function readCookie(header: string | undefined, key: string) {
  return header
    ?.split(";")
    .map((part) => part.trim().split("="))
    .find(([name]) => name === key)?.[1];
}

export function attachRealtime(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: config.WEB_ORIGIN, credentials: true }
  });

  io.use((socket, next) => {
    const token =
      typeof socket.handshake.auth.token === "string"
        ? socket.handshake.auth.token
        : readCookie(socket.handshake.headers.cookie, "lb_access_token");
    if (typeof token !== "string") return next(new Error("Unauthorized"));

    try {
      const payload = verifyAccessToken(token);
      socket.data.organizationId = payload.organizationId;
      return next();
    } catch {
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`org:${socket.data.organizationId}`);
  });

  return io;
}

export function publishActivity(organizationId: string, event: RealtimeEvent) {
  io?.to(`org:${organizationId}`).emit("activity:new", event);
}
