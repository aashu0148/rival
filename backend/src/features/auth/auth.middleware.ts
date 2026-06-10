import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthUser } from "../../contract/index.js";
import { USER_ROLE } from "../../contract/index.js";
import { AuthError, ForbiddenError } from "../../infra/errors.js";
import { verifyAccessToken } from "./jwt.js";

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}

export async function requireAuth(req: FastifyRequest, _reply: FastifyReply): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new AuthError("Missing bearer token");
  }
  const token = header.slice(7).trim();
  if (!token) throw new AuthError("Missing bearer token");
  const payload = await verifyAccessToken(token);
  req.authUser = { id: payload.sub, email: payload.email, role: payload.role };
}

export async function requireAdmin(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  await requireAuth(req, reply);
  if (req.authUser?.role !== USER_ROLE.ADMIN) {
    throw new ForbiddenError("Admin role required");
  }
}

export function getAuthUser(req: FastifyRequest): AuthUser {
  if (!req.authUser) throw new AuthError("Not authenticated");
  return req.authUser;
}
