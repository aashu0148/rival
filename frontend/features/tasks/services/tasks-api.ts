import {
  API_ROUTES,
  type AdminTask,
  type CreateTaskInput,
  type ListTasksQuery,
  type PaginatedResponse,
  type Task,
  type TaskActivity,
  type UpdateTaskInput,
} from "@/lib/contract"
import { apiRequest } from "@/lib/api-client"

interface AuthedArgs {
  token: string
}

export function createTaskApi(args: AuthedArgs & { input: CreateTaskInput }): Promise<Task> {
  return apiRequest<Task>({
    method: "POST",
    path: API_ROUTES.TASKS,
    token: args.token,
    body: args.input,
  })
}

export function listTasksApi(
  args: AuthedArgs & { query: Partial<ListTasksQuery> },
): Promise<PaginatedResponse<Task>> {
  return apiRequest<PaginatedResponse<Task>>({
    method: "GET",
    path: API_ROUTES.TASKS,
    token: args.token,
    query: args.query as Record<string, string | number | undefined>,
  })
}

export function getTaskApi(args: AuthedArgs & { id: string }): Promise<Task> {
  return apiRequest<Task>({
    method: "GET",
    path: API_ROUTES.TASK_BY_ID(args.id),
    token: args.token,
  })
}

export function updateTaskApi(
  args: AuthedArgs & { id: string; patch: UpdateTaskInput },
): Promise<Task> {
  return apiRequest<Task>({
    method: "PATCH",
    path: API_ROUTES.TASK_BY_ID(args.id),
    token: args.token,
    body: args.patch,
  })
}

export function deleteTaskApi(args: AuthedArgs & { id: string }): Promise<void> {
  return apiRequest<void>({
    method: "DELETE",
    path: API_ROUTES.TASK_BY_ID(args.id),
    token: args.token,
  })
}

export function listActivitiesApi(
  args: AuthedArgs & { id: string },
): Promise<TaskActivity[]> {
  return apiRequest<TaskActivity[]>({
    method: "GET",
    path: API_ROUTES.TASK_ACTIVITIES(args.id),
    token: args.token,
  })
}

export function listAdminTasksApi(
  args: AuthedArgs & { query: Partial<ListTasksQuery> },
): Promise<PaginatedResponse<AdminTask>> {
  return apiRequest<PaginatedResponse<AdminTask>>({
    method: "GET",
    path: API_ROUTES.ADMIN_TASKS,
    token: args.token,
    query: args.query as Record<string, string | number | undefined>,
  })
}
