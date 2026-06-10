export const API_ROUTES = {
  AUTH_SIGNUP: "/auth/signup",
  AUTH_LOGIN: "/auth/login",
  AUTH_ME: "/auth/me",
  TASKS: "/tasks",
  TASK_BY_ID: (id: string) => `/tasks/${id}`,
  TASK_ACTIVITIES: (id: string) => `/tasks/${id}/activities`,
  TASKS_STREAM: "/tasks/stream",
  ADMIN_TASKS: "/admin/tasks",
} as const;
