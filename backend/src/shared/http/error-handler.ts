import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import { AppError, ERROR_CODE } from "../../infra/errors.js";
import { logger } from "../../infra/logger.js";

export function buildErrorHandler() {
  return function errorHandler(
    err: FastifyError,
    req: FastifyRequest,
    reply: FastifyReply
  ): void {
    if (err instanceof ZodError) {
      reply.status(400).send({
        error: {
          code: ERROR_CODE.VALIDATION,
          message: "Invalid input",
          details: err.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
      });
      return;
    }

    if (err instanceof AppError) {
      reply.status(err.statusCode).send({
        error: { code: err.code, message: err.message, details: err.details },
      });
      return;
    }

    logger.error({
      event: "http.unhandled_error",
      method: req.method,
      url: req.url,
      err: err.message,
      stack: err.stack,
    });
    reply.status(500).send({
      error: { code: ERROR_CODE.INTERNAL, message: "Internal server error" },
    });
  };
}
