import type { FastifyInstance } from "fastify";
import { prisma } from "@lumenboard/db";
import { chatSchema } from "@lumenboard/shared";
import { requireAuth } from "../../plugins/auth";
import { audit } from "../audit/audit.service";
import { answerKnowledgeQuestion } from "./ai.service";
import { enqueueAiJob } from "../queue/ai-job.queue";

export async function aiRoutes(app: FastifyInstance) {
  app.post("/ai/chat", { preHandler: requireAuth }, async (request, reply) => {
    const input = chatSchema.parse(request.body);
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, organizationId: request.user.organizationId },
      include: { documents: { orderBy: { updatedAt: "desc" }, take: 10 } }
    });

    if (!project) return reply.code(404).send({ error: "Project not found" });

    const context = project.documents
      .map((document) => `# ${document.title}\n${document.summary ?? document.body}`)
      .join("\n\n");

    const session = await prisma.chatSession.create({
      data: {
        title: input.prompt.slice(0, 80),
        projectId: project.id,
        messages: {
          create: {
            role: "user",
            content: input.prompt,
            userId: request.user.id
          }
        }
      }
    });

    const answer = await enqueueAiJob(() =>
      answerKnowledgeQuestion({
      prompt: input.prompt,
      projectName: project.name,
      context
      })
    );

    const assistantMessage = await prisma.message.create({
      data: {
        role: "assistant",
        content: answer,
        chatSessionId: session.id
      }
    });

    await audit({
      action: "AI_MESSAGE_CREATED",
      organizationId: request.user.organizationId,
      actorId: request.user.id,
      metadata: { projectId: project.id, sessionId: session.id }
    });

    return {
      data: {
        sessionId: session.id,
        message: assistantMessage
      },
      requestId: request.id
    };
  });
}
