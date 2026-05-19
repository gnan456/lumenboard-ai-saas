import type { FastifyInstance } from "fastify";

const startedAt = Date.now();
const counters = {
  requests: 0,
  errors: 0
};

export async function observabilityPlugin(app: FastifyInstance) {
  app.addHook("onResponse", async (_request, reply) => {
    counters.requests += 1;
    if (reply.statusCode >= 500) counters.errors += 1;
  });

  app.get("/metrics", async () => ({
    service: "lumenboard-api",
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    requestsTotal: counters.requests,
    errorsTotal: counters.errors,
    timestamp: new Date().toISOString()
  }));
}
