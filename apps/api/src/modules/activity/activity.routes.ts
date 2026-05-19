import type { FastifyInstance } from "fastify";
import { prisma } from "@lumenboard/db";
import { requireAuth } from "../../plugins/auth";

export async function activityRoutes(app: FastifyInstance) {
  app.get("/activity", { preHandler: requireAuth }, async (request) => {
    const events = await prisma.auditEvent.findMany({
      where: { organizationId: request.user.organizationId },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { actor: { select: { name: true, email: true } } }
    });

    return { data: events, requestId: request.id };
  });
}
