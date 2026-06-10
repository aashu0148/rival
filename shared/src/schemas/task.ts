import { z } from "zod";
import { TASK_STATUSES } from "../constants/task-status.js";
import { TASK_PRIORITIES } from "../constants/task-priority.js";

export const TITLE_MIN = 1;
export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 5000;
export const SEARCH_MAX = 200;

export const PAGE_SIZE_DEFAULT = 20;
export const PAGE_SIZE_MAX = 100;

export const TASK_SORT_FIELDS = ["dueDate", "priority", "createdAt"] as const;
export type TaskSortField = (typeof TASK_SORT_FIELDS)[number];

export const SORT_ORDERS = ["asc", "desc"] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

const isoDateOrNull = z
  .string()
  .datetime({ offset: true })
  .nullable()
  .optional();

export const createTaskSchema = z.object({
  title: z.string().trim().min(TITLE_MIN).max(TITLE_MAX),
  description: z.string().trim().max(DESCRIPTION_MAX).nullable().optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueDate: isoDateOrNull,
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(TITLE_MIN).max(TITLE_MAX).optional(),
    description: z.string().trim().max(DESCRIPTION_MAX).nullable().optional(),
    status: z.enum(TASK_STATUSES).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    dueDate: isoDateOrNull,
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "At least one field is required",
  });

export const listTasksQuerySchema = z.object({
  status: z.enum(TASK_STATUSES).optional(),
  search: z.string().trim().max(SEARCH_MAX).optional(),
  sortBy: z.enum(TASK_SORT_FIELDS).default("createdAt"),
  sortOrder: z.enum(SORT_ORDERS).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
