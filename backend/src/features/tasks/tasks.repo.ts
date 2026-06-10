import { pool } from "../../infra/db.js";
import type {
  AdminTask,
  CreateTaskInput,
  ListTasksQuery,
  Task,
  TaskActivity,
  TaskActivityAction,
  TaskStatus,
  UpdateTaskInput,
} from "../../contract/index.js";

interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Task["priority"];
  due_date: Date | null;
  created_at: Date;
  updated_at: Date;
}

interface AdminTaskRow extends TaskRow {
  user_email: string;
}

interface TaskActivityRow {
  id: string;
  task_id: string;
  user_id: string;
  action: TaskActivityAction;
  changes: Record<string, { from: unknown; to: unknown }> | null;
  created_at: Date;
}

function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date ? row.due_date.toISOString() : null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function mapAdminTask(row: AdminTaskRow): AdminTask {
  return { ...mapTask(row), userEmail: row.user_email };
}

function mapActivity(row: TaskActivityRow): TaskActivity {
  return {
    id: row.id,
    taskId: row.task_id,
    userId: row.user_id,
    action: row.action,
    changes: row.changes,
    createdAt: row.created_at.toISOString(),
  };
}

const SORT_COLUMN: Record<ListTasksQuery["sortBy"], string> = {
  dueDate: "due_date",
  priority: "priority",
  createdAt: "created_at",
};

export async function insertTask(args: {
  userId: string;
  input: CreateTaskInput;
}): Promise<Task> {
  const { userId, input } = args;
  const { rows } = await pool.query<TaskRow>(
    `INSERT INTO tasks (user_id, title, description, status, priority, due_date)
     VALUES ($1, $2, $3, COALESCE($4::task_status, 'todo'), COALESCE($5::task_priority, 'medium'), $6)
     RETURNING id, user_id, title, description, status, priority, due_date, created_at, updated_at`,
    [
      userId,
      input.title,
      input.description ?? null,
      input.status ?? null,
      input.priority ?? null,
      input.dueDate ?? null,
    ]
  );
  return mapTask(rows[0]);
}

export async function findTaskById(args: {
  taskId: string;
  userId?: string;
}): Promise<Task | null> {
  const { taskId, userId } = args;
  if (userId) {
    const { rows } = await pool.query<TaskRow>(
      `SELECT id, user_id, title, description, status, priority, due_date, created_at, updated_at
       FROM tasks WHERE id = $1 AND user_id = $2`,
      [taskId, userId]
    );
    return rows[0] ? mapTask(rows[0]) : null;
  }
  const { rows } = await pool.query<TaskRow>(
    `SELECT id, user_id, title, description, status, priority, due_date, created_at, updated_at
     FROM tasks WHERE id = $1`,
    [taskId]
  );
  return rows[0] ? mapTask(rows[0]) : null;
}

export interface ListTasksResult {
  items: Task[];
  total: number;
}

export async function listTasks(args: {
  userId: string;
  query: ListTasksQuery;
}): Promise<ListTasksResult> {
  const { userId, query } = args;
  const where: string[] = ["user_id = $1"];
  const params: unknown[] = [userId];

  if (query.status) {
    params.push(query.status);
    where.push(`status = $${params.length}`);
  }
  if (query.search) {
    params.push(`%${query.search.toLowerCase()}%`);
    where.push(`lower(title) LIKE $${params.length}`);
  }

  const whereSql = where.join(" AND ");
  const sortCol = SORT_COLUMN[query.sortBy];
  const sortDir = query.sortOrder.toUpperCase();
  const offset = (query.page - 1) * query.pageSize;

  const itemsParams = [...params, query.pageSize, offset];
  const itemsSql = `
    SELECT id, user_id, title, description, status, priority, due_date, created_at, updated_at
    FROM tasks
    WHERE ${whereSql}
    ORDER BY ${sortCol} ${sortDir} NULLS LAST, id ASC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;
  const itemsRes = await pool.query<TaskRow>(itemsSql, itemsParams);

  const countRes = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM tasks WHERE ${whereSql}`,
    params
  );

  return {
    items: itemsRes.rows.map(mapTask),
    total: Number(countRes.rows[0].count),
  };
}

export async function listAdminTasks(args: {
  query: ListTasksQuery;
}): Promise<{ items: AdminTask[]; total: number }> {
  const { query } = args;
  const where: string[] = ["1 = 1"];
  const params: unknown[] = [];

  if (query.status) {
    params.push(query.status);
    where.push(`t.status = $${params.length}`);
  }
  if (query.search) {
    params.push(`%${query.search.toLowerCase()}%`);
    where.push(`lower(t.title) LIKE $${params.length}`);
  }

  const whereSql = where.join(" AND ");
  const sortCol = SORT_COLUMN[query.sortBy];
  const sortDir = query.sortOrder.toUpperCase();
  const offset = (query.page - 1) * query.pageSize;

  const itemsParams = [...params, query.pageSize, offset];
  const itemsSql = `
    SELECT t.id, t.user_id, t.title, t.description, t.status, t.priority, t.due_date,
           t.created_at, t.updated_at, u.email AS user_email
    FROM tasks t
    JOIN users u ON u.id = t.user_id
    WHERE ${whereSql}
    ORDER BY t.${sortCol} ${sortDir} NULLS LAST, t.id ASC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;
  const itemsRes = await pool.query<AdminTaskRow>(itemsSql, itemsParams);

  const countRes = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM tasks t WHERE ${whereSql}`,
    params
  );

  return {
    items: itemsRes.rows.map(mapAdminTask),
    total: Number(countRes.rows[0].count),
  };
}

export async function updateTaskRow(args: {
  taskId: string;
  userId: string;
  patch: UpdateTaskInput;
}): Promise<Task | null> {
  const { taskId, userId, patch } = args;
  const sets: string[] = [];
  const params: unknown[] = [];

  const push = (col: string, value: unknown): void => {
    params.push(value);
    sets.push(`${col} = $${params.length}`);
  };

  if (patch.title !== undefined) push("title", patch.title);
  if (patch.description !== undefined) push("description", patch.description);
  if (patch.status !== undefined) push("status", patch.status);
  if (patch.priority !== undefined) push("priority", patch.priority);
  if (patch.dueDate !== undefined) push("due_date", patch.dueDate);
  sets.push("updated_at = now()");

  params.push(taskId);
  params.push(userId);
  const sql = `
    UPDATE tasks SET ${sets.join(", ")}
    WHERE id = $${params.length - 1} AND user_id = $${params.length}
    RETURNING id, user_id, title, description, status, priority, due_date, created_at, updated_at
  `;
  const { rows } = await pool.query<TaskRow>(sql, params);
  return rows[0] ? mapTask(rows[0]) : null;
}

export async function deleteTaskRow(args: { taskId: string; userId: string }): Promise<boolean> {
  const { taskId, userId } = args;
  const res = await pool.query("DELETE FROM tasks WHERE id = $1 AND user_id = $2", [
    taskId,
    userId,
  ]);
  return (res.rowCount ?? 0) > 0;
}

export async function insertActivity(args: {
  taskId: string;
  userId: string;
  action: TaskActivityAction;
  changes?: Record<string, { from: unknown; to: unknown }> | null;
}): Promise<void> {
  await pool.query(
    `INSERT INTO task_activities (task_id, user_id, action, changes)
     VALUES ($1, $2, $3, $4)`,
    [args.taskId, args.userId, args.action, args.changes ? JSON.stringify(args.changes) : null]
  );
}

export async function listActivitiesForTask(taskId: string): Promise<TaskActivity[]> {
  const { rows } = await pool.query<TaskActivityRow>(
    `SELECT id, task_id, user_id, action, changes, created_at
     FROM task_activities WHERE task_id = $1 ORDER BY created_at DESC`,
    [taskId]
  );
  return rows.map(mapActivity);
}
