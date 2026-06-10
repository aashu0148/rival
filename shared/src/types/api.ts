import type { TaskStatus } from "../constants/task-status.js";
import type { TaskPriority } from "../constants/task-priority.js";
import type { UserRole } from "../constants/user-role.js";
import type { TaskActivityAction } from "../constants/task-activity-action.js";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTask extends Task {
  userEmail: string;
}

export interface TaskActivity {
  id: string;
  taskId: string;
  userId: string;
  action: TaskActivityAction;
  changes: Record<string, { from: unknown; to: unknown }> | null;
  createdAt: string;
}

export type TaskStreamEvent =
  | { type: "task.created"; task: Task }
  | { type: "task.updated"; task: Task }
  | { type: "task.deleted"; taskId: string };
