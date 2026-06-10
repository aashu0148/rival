import { TASK_ACTIVITY_ACTION } from "../../contract/index.js";
import type {
  CreateTaskInput,
  ListTasksQuery,
  PaginatedResponse,
  Task,
  TaskActivity,
  UpdateTaskInput,
} from "../../contract/index.js";
import { NotFoundError } from "../../infra/errors.js";
import {
  deleteTaskRow,
  findTaskById,
  insertActivity,
  insertTask,
  listActivitiesForTask,
  listAdminTasks,
  listTasks,
  updateTaskRow,
} from "./tasks.repo.js";
import { taskEvents } from "./task-events.js";

export async function createTask(args: {
  userId: string;
  input: CreateTaskInput;
}): Promise<Task> {
  const task = await insertTask(args);
  await insertActivity({
    taskId: task.id,
    userId: args.userId,
    action: TASK_ACTIVITY_ACTION.CREATED,
    changes: null,
  });
  taskEvents.publish(task.userId, { type: "task.created", task });
  return task;
}

export async function getTask(args: { userId: string; taskId: string }): Promise<Task> {
  const task = await findTaskById({ taskId: args.taskId, userId: args.userId });
  if (!task) throw new NotFoundError("Task not found");
  return task;
}

export async function listTasksForUser(args: {
  userId: string;
  query: ListTasksQuery;
}): Promise<PaginatedResponse<Task>> {
  const { items, total } = await listTasks(args);
  return { items, total, page: args.query.page, pageSize: args.query.pageSize };
}

export async function listAllTasksForAdmin(args: {
  query: ListTasksQuery;
}): Promise<PaginatedResponse<Awaited<ReturnType<typeof listAdminTasks>>["items"][number]>> {
  const { items, total } = await listAdminTasks(args);
  return { items, total, page: args.query.page, pageSize: args.query.pageSize };
}

function diff(before: Task, patch: UpdateTaskInput): Record<string, { from: unknown; to: unknown }> {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  const fields = ["title", "description", "status", "priority", "dueDate"] as const;
  for (const field of fields) {
    if (patch[field] === undefined) continue;
    const before_ = before[field];
    const after_ = patch[field] ?? null;
    if (before_ !== after_) changes[field] = { from: before_, to: after_ };
  }
  return changes;
}

export async function updateTask(args: {
  userId: string;
  taskId: string;
  patch: UpdateTaskInput;
}): Promise<Task> {
  const before = await findTaskById({ taskId: args.taskId, userId: args.userId });
  if (!before) throw new NotFoundError("Task not found");

  const changes = diff(before, args.patch);
  if (Object.keys(changes).length === 0) return before;

  const updated = await updateTaskRow({
    taskId: args.taskId,
    userId: args.userId,
    patch: args.patch,
  });
  if (!updated) throw new NotFoundError("Task not found");

  const isStatusOnly = "status" in changes && Object.keys(changes).length === 1;
  await insertActivity({
    taskId: updated.id,
    userId: args.userId,
    action: isStatusOnly ? TASK_ACTIVITY_ACTION.STATUS_CHANGED : TASK_ACTIVITY_ACTION.UPDATED,
    changes,
  });
  taskEvents.publish(updated.userId, { type: "task.updated", task: updated });
  return updated;
}

export async function deleteTask(args: {
  userId: string;
  taskId: string;
}): Promise<void> {
  const before = await findTaskById({ taskId: args.taskId, userId: args.userId });
  if (!before) throw new NotFoundError("Task not found");
  const ok = await deleteTaskRow(args);
  if (!ok) throw new NotFoundError("Task not found");
  await insertActivity({
    taskId: args.taskId,
    userId: args.userId,
    action: TASK_ACTIVITY_ACTION.DELETED,
    changes: null,
  });
  taskEvents.publish(before.userId, { type: "task.deleted", taskId: args.taskId });
}

export async function getActivitiesForTask(args: {
  userId: string;
  taskId: string;
  isAdmin: boolean;
}): Promise<TaskActivity[]> {
  const task = await findTaskById({
    taskId: args.taskId,
    userId: args.isAdmin ? undefined : args.userId,
  });
  if (!task) throw new NotFoundError("Task not found");
  return listActivitiesForTask(args.taskId);
}
