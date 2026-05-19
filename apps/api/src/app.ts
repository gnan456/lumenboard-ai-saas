import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { ZodError } from "zod";
import { config } from "./config";
import { observabilityPlugin } from "./plugins/observability";
import { activityRoutes } from "./modules/activity/activity.routes";
import { aiRoutes } from "./modules/ai/ai.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import { projectRoutes } from "./modules/projects/project.routes";

export function buildApp() {
  const app = Fastify({
    logger: config.NODE_ENV !== "test",
    requestIdHeader: "x-request-id"
  });

  app.register(helmet);
  app.register(cookie, { secret: config.JWT_SECRET });
  app.register(cors, { origin: config.WEB_ORIGIN, credentials: true });
  app.register(rateLimit, { max: 120, timeWindow: "1 minute" });
  app.register(observabilityPlugin);

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: "Validation failed",
        details: error.flatten(),
        requestId: request.id
      });
    }

    request.log.error(error);
    return reply.code(500).send({ error: "Internal server error", requestId: request.id });
  });

  app.get("/health", async () => ({ ok: true }));
  app.register(authRoutes, { prefix: "/v1" });
  app.register(projectRoutes, { prefix: "/v1" });
  app.register(aiRoutes, { prefix: "/v1" });
  app.register(activityRoutes, { prefix: "/v1" });

  return app;
}
