import type { FastifyInstance } from "fastify";
import { API_ROUTES, type AuthResponse, type Task } from "../../src/contract/index.js";

export interface RegisteredUser {
  token: string;
  user: AuthResponse["user"];
}

export async function registerUser(
  app: FastifyInstance,
  args: { email: string; password?: string },
): Promise<RegisteredUser> {
  const res = await app.inject({
    method: "POST",
    url: API_ROUTES.AUTH_SIGNUP,
    payload: { email: args.email, password: args.password ?? "password123" },
  });
  if (res.statusCode !== 201) {
    throw new Error(`signup failed: ${res.statusCode} ${res.body}`);
  }
  return res.json() as RegisteredUser;
}

export async function createTaskFor(
  app: FastifyInstance,
  args: { token: string; title?: string; [key: string]: unknown },
): Promise<Task> {
  const { token, ...rest } = args;
  const res = await app.inject({
    method: "POST",
    url: API_ROUTES.TASKS,
    headers: { authorization: `Bearer ${token}` },
    payload: { title: rest.title ?? "Test task", ...rest },
  });
  if (res.statusCode !== 201) {
    throw new Error(`create task failed: ${res.statusCode} ${res.body}`);
  }
  return res.json() as Task;
}
