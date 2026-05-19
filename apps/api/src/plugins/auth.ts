import type { FastifyReply, FastifyRequest } from "fastify";
import jwt from "jsonwebtoken";
import { prisma } from "@lumenboard/db";
import { config } from "../config";

export type JwtPayload = {
  sub: string;
  organizationId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
};

export function signAccessToken(payload: JwtPayload) {
  return jwt.sign(payload, config.JWT_SECRET, { expiresIn: "7d" });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, config.JWT_SECRET) as JwtPayload;
}

export function setAuthCookie(reply: FastifyReply, token: string) {
  reply.setCookie("lb_access_token", token, {
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: config.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export function clearAuthCookie(reply: FastifyReply) {
  reply.clearCookie("lb_access_token", { path: "/" });
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const header = request.headers.authorization;
  const token = header?.startsWith("Bearer ")
    ? header.slice(7)
    : request.cookies.lb_access_token;

  if (!token) {
    return reply.code(401).send({ error: "Unauthorized" });
  }

  try {
    const payload = verifyAccessToken(token);
    const membership = await prisma.membership.findFirst({
      where: { userId: payload.sub, organizationId: payload.organizationId },
      include: { user: true }
    });

    if (!membership) {
      return reply.code(401).send({ error: "Unauthorized" });
    }

    request.user = {
      id: membership.user.id,
      name: membership.user.name,
      email: membership.user.email,
      organizationId: membership.organizationId,
      role: membership.role
    };
  } catch {
    return reply.code(401).send({ error: "Unauthorized" });
  }
}

declare module "fastify" {
  interface FastifyRequest {
    user: {
      id: string;
      name: string;
      email: string;
      organizationId: string;
      role: "OWNER" | "ADMIN" | "MEMBER";
    };
  }
}
