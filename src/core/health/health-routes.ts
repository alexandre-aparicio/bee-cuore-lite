import type { FastifyInstance } from "fastify";

export interface ReadinessProbe {
  ping(): Promise<void>;
}

export function registerHealthRoutes(app: FastifyInstance, probe: ReadinessProbe): void {
  app.get("/health/live", async (_request, reply) => reply.code(200).send({
    status: "ok",
    checks: { process: "ok" }
  }));
  app.get("/health/ready", async (_request, reply) => {
    try {
      await probe.ping();
      return reply.code(200).send({ status: "ready", checks: { database: "ok" } });
    } catch {
      return reply.code(503).send({ status: "not_ready", checks: { database: "unavailable" } });
    }
  });
}
