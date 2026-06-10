import Fastify from "fastify";
import cors from "@fastify/cors";
import { config } from "./config.js";
import { logger, loggerOptions } from "./infra/logger.js";
import { closeDb } from "./infra/db.js";
import { buildErrorHandler } from "./shared/http/error-handler.js";
import { registerAuthRoutes } from "./features/auth/auth.routes.js";
import { registerTaskRoutes } from "./features/tasks/tasks.routes.js";

export async function buildApp() {
  const app = Fastify({ logger: loggerOptions, disableRequestLogging: false });
  await app.register(cors, {
    origin: config.corsOrigin === "*" ? true : config.corsOrigin.split(",").map((o) => o.trim()),
    credentials: true,
  });
  app.setErrorHandler(buildErrorHandler());
  app.get("/health", async () => ({ status: "ok" }));
  await registerAuthRoutes(app);
  await registerTaskRoutes(app);
  return app;
}

async function main(): Promise<void> {
  const app = await buildApp();
  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ event: "server.shutdown", signal });
    try {
      await app.close();
      await closeDb();
      process.exit(0);
    } catch (err) {
      logger.error({ event: "server.shutdown_error", err: (err as Error).message });
      process.exit(1);
    }
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  try {
    await app.listen({ port: config.port, host: "0.0.0.0" });
    logger.info({ event: "server.started", port: config.port });
  } catch (err) {
    logger.error({ event: "server.start_failed", err: (err as Error).message });
    process.exit(1);
  }
}

const isEntry = import.meta.url === `file://${process.argv[1]}`;
if (isEntry) {
  void main();
}
