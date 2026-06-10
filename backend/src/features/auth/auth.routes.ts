import type { FastifyInstance } from "fastify";
import { API_ROUTES, loginSchema, signupSchema } from "../../contract/index.js";
import { getAuthUser, requireAuth } from "./auth.middleware.js";
import { loginUser, signupUser } from "./auth.service.js";

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  app.post(API_ROUTES.AUTH_SIGNUP, async (req, reply) => {
    const input = signupSchema.parse(req.body);
    const result = await signupUser(input);
    reply.status(201).send(result);
  });

  app.post(API_ROUTES.AUTH_LOGIN, async (req, reply) => {
    const input = loginSchema.parse(req.body);
    const result = await loginUser(input);
    reply.send(result);
  });

  app.get(API_ROUTES.AUTH_ME, { preHandler: requireAuth }, async (req) => {
    return { user: getAuthUser(req) };
  });
}
