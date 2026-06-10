export const TASK_ACTIVITY_ACTION = {
  CREATED: "created",
  UPDATED: "updated",
  DELETED: "deleted",
  STATUS_CHANGED: "status_changed",
} as const;

export const TASK_ACTIVITY_ACTIONS = [
  TASK_ACTIVITY_ACTION.CREATED,
  TASK_ACTIVITY_ACTION.UPDATED,
  TASK_ACTIVITY_ACTION.DELETED,
  TASK_ACTIVITY_ACTION.STATUS_CHANGED,
] as const;

export type TaskActivityAction = (typeof TASK_ACTIVITY_ACTIONS)[number];
