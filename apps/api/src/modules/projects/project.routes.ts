import type { FastifyInstance } from "fastify";
import { prisma } from "@lumenboard/db";
import { documentSchema, projectSchema } from "@lumenboard/shared";
import { requireAuth } from "../../plugins/auth";
import { audit } from "../audit/audit.service";

export async function projectRoutes(app: FastifyInstance) {
  app.get("/projects", { preHandler: requireAuth }, async (request) => {
    const projects = await prisma.project.findMany({
      where: { organizationId: request.user.organizationId },
      include: { documents: { take: 3, orderBy: { createdAt: "desc" } } },
      orderBy: { updatedAt: "desc" }
    });

    return { data: projects, requestId: request.id };
  });

  app.post("/projects", { preHandler: requireAuth }, async (request) => {
    const input = projectSchema.parse(request.body);
    const project = await prisma.project.create({
      data: {
        ...input,
        organizationId: request.user.organizationId
      }
    });

    await audit({
      action: "PROJECT_CREATED",
      organizationId: request.user.organizationId,
      actorId: request.user.id,
      metadata: { projectId: project.id, name: project.name }
    });

    return { data: project, requestId: request.id };
  });

  app.get("/projects/:id", { preHandler: requireAuth }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const project = await prisma.project.findFirst({
      where: { id, organizationId: request.user.organizationId },
      include: {
        documents: { orderBy: { createdAt: "desc" } },
        chatSessions: { include: { messages: { orderBy: { createdAt: "asc" } } } }
      }
    });

    if (!project) return reply.code(404).send({ error: "Project not found" });
    return { data: project, requestId: request.id };
  });

  app.post("/projects/:id/documents", { preHandler: requireAuth }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const input = documentSchema.parse(request.body);
    const project = await prisma.project.findFirst({
      where: { id, organizationId: request.user.organizationId }
    });

    if (!project) return reply.code(404).send({ error: "Project not found" });

    const document = await prisma.document.create({
      data: {
        ...input,
        projectId: project.id,
        summary: input.body.slice(0, 220)
      }
    });

    await audit({
      action: "DOCUMENT_CREATED",
      organizationId: request.user.organizationId,
      actorId: request.user.id,
      metadata: { projectId: project.id, documentId: document.id, title: document.title }
    });

    return { data: document, requestId: request.id };
  });
}
