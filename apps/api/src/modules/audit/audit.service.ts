import { prisma, type AuditAction, type Prisma } from "@lumenboard/db";
import { publishActivity } from "../../plugins/events";

export async function audit(input: {
  action: AuditAction;
  organizationId: string;
  actorId?: string;
  metadata?: Record<string, unknown>;
}) {
  const event = await prisma.auditEvent.create({
    data: {
      action: input.action,
      organizationId: input.organizationId,
      actorId: input.actorId,
      metadata: (input.metadata ?? {}) as Prisma.InputJsonValue
    }
  });

  publishActivity(input.organizationId, {
    action: event.action,
    metadata: event.metadata as Record<string, unknown>,
    createdAt: event.createdAt.toISOString()
  });

  return event;
}
