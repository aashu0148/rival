import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  API_ROUTES,
  USER_ROLE,
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from "../../contract/index.js";
import { z } from "zod";
import { getAuthUser, requireAdmin, requireAuth } from "../auth/auth.middleware.js";
import {
  createTask,
  deleteTask,
  getActivitiesForTask,
  getTask,
  listAllTasksForAdmin,
  listTasksForUser,
  updateTask,
} from "./tasks.service.js";
import { taskEvents } from "./task-events.js";

const SSE_HEARTBEAT_MS = 25_000;

const idParamSchema = z.object({ id: z.string().uuid() });

export async function registerTaskRoutes(app: FastifyInstance): Promise<void> {
  app.post(API_ROUTES.TASKS, { preHandler: requireAuth }, async (req, reply) => {
    const user = getAuthUser(req);
    const input = createTaskSchema.parse(req.body);
    const task = await createTask({ userId: user.id, input });
    reply.status(201).send(task);
  });

  app.get(API_ROUTES.TASKS, { preHandler: requireAuth }, async (req) => {
    const user = getAuthUser(req);
    const query = listTasksQuerySchema.parse(req.query);
    return listTasksForUser({ userId: user.id, query });
  });

  app.get("/tasks/:id", { preHandler: requireAuth }, async (req) => {
    const user = getAuthUser(req);
    const { id } = idParamSchema.parse(req.params);
    return getTask({ userId: user.id, taskId: id });
  });

  app.patch("/tasks/:id", { preHandler: requireAuth }, async (req) => {
    const user = getAuthUser(req);
    const { id } = idParamSchema.parse(req.params);
    const patch = updateTaskSchema.parse(req.body);
    return updateTask({ userId: user.id, taskId: id, patch });
  });

  app.delete("/tasks/:id", { preHandler: requireAuth }, async (req, reply) => {
    const user = getAuthUser(req);
    const { id } = idParamSchema.parse(req.params);
    await deleteTask({ userId: user.id, taskId: id });
    reply.status(204).send();
  });

  app.get("/tasks/:id/activities", { preHandler: requireAuth }, async (req) => {
    const user = getAuthUser(req);
    const { id } = idParamSchema.parse(req.params);
    return getActivitiesForTask({
      userId: user.id,
      taskId: id,
      isAdmin: user.role === USER_ROLE.ADMIN,
    });
  });

  app.get(API_ROUTES.TASKS_STREAM, { preHandler: requireAuth }, async (req, reply) => {
    await registerSseConnection(req, reply);
  });

  app.get(API_ROUTES.ADMIN_TASKS, { preHandler: requireAdmin }, async (req) => {
    const query = listTasksQuerySchema.parse(req.query);
    return listAllTasksForAdmin({ query });
  });
}

async function registerSseConnection(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const user = getAuthUser(req);
  const isAdmin = user.role === USER_ROLE.ADMIN;

  reply.raw.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  reply.raw.write(`: connected\n\n`);

  const send = (event: unknown): void => {
    reply.raw.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  const unsubscribe = taskEvents.subscribe(({ ownerId, event }) => {
    if (!isAdmin && ownerId !== user.id) return;
    send(event);
  });

  const heartbeat = setInterval(() => {
    reply.raw.write(`: ping\n\n`);
  }, SSE_HEARTBEAT_MS);

  const cleanup = (): void => {
    clearInterval(heartbeat);
    unsubscribe();
  };

  req.raw.on("close", cleanup);
  reply.raw.on("close", cleanup);

  return new Promise<void>((resolve) => {
    req.raw.on("close", () => resolve());
  });
}
