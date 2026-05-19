import type { FastifyInstance } from "fastify";
import { hash, verify } from "argon2";
import { prisma } from "@lumenboard/db";
import { loginSchema, registerSchema } from "@lumenboard/shared";
import { clearAuthCookie, requireAuth, setAuthCookie, signAccessToken } from "../../plugins/auth";
import { audit } from "../audit/audit.service";

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/register", async (request, reply) => {
    const input = registerSchema.parse(request.body);
    const existing = await prisma.user.findUnique({ where: { email: input.email } });

    if (existing) {
      return reply.code(409).send({ error: "Email is already registered" });
    }

    const organization = await prisma.organization.create({
      data: {
        name: input.organizationName,
        slug: `${slugify(input.organizationName)}-${crypto.randomUUID().slice(0, 8)}`,
        members: {
          create: {
            role: "OWNER",
            user: {
              create: {
                name: input.name,
                email: input.email,
                passwordHash: await hash(input.password)
              }
            }
          }
        }
      },
      include: { members: { include: { user: true } } }
    });

    const membership = organization.members[0];
    await audit({
      action: "USER_REGISTERED",
      organizationId: organization.id,
      actorId: membership.user.id,
      metadata: { email: membership.user.email }
    });

    const token = signAccessToken({
      sub: membership.user.id,
      organizationId: organization.id,
      role: "OWNER"
    });
    setAuthCookie(reply, token);

    return {
      data: {
        token,
        user: {
          id: membership.user.id,
          name: membership.user.name,
          email: membership.user.email,
          organizationId: organization.id,
          role: "OWNER"
        }
      },
      requestId: request.id
    };
  });

  app.post("/auth/login", async (request, reply) => {
    const input = loginSchema.parse(request.body);
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { memberships: true }
    });

    if (!user || !(await verify(user.passwordHash, input.password)) || !user.memberships[0]) {
      return reply.code(401).send({ error: "Invalid credentials" });
    }

    const membership = user.memberships[0];

    const token = signAccessToken({
      sub: user.id,
      organizationId: membership.organizationId,
      role: membership.role
    });
    setAuthCookie(reply, token);

    return {
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          organizationId: membership.organizationId,
          role: membership.role
        }
      },
      requestId: request.id
    };
  });

  app.get("/me", { preHandler: requireAuth }, async (request) => ({
    data: request.user,
    requestId: request.id
  }));

  app.post("/auth/logout", { preHandler: requireAuth }, async (_request, reply) => {
    clearAuthCookie(reply);
    return { data: { ok: true }, requestId: _request.id };
  });
}
