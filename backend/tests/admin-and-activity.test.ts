import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { API_ROUTES, type AdminTask, type AuthResponse, type PaginatedResponse, type TaskActivity } from "../src/contract/index.js";
import { getApp, promoteToAdmin, resetDatabase, teardown } from "./helpers/test-app.js";
import { createTaskFor, registerUser } from "./helpers/factories.js";

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await teardown();
});

describe("admin role + activity log", () => {
  it("blocks non-admins from /admin/tasks, lets admins see every user's tasks, and records activity entries", async () => {
    const app = await getApp();
    const regular = await registerUser(app, { email: "reg@example.com" });
    const adminSignup = await registerUser(app, {
      email: "boss@example.com",
      password: "admin-pass-1",
    });
    await promoteToAdmin(adminSignup.user.id);

    // Re-login so the JWT carries the new admin role
    const reLogin = await app.inject({
      method: "POST",
      url: API_ROUTES.AUTH_LOGIN,
      payload: { email: "boss@example.com", password: "admin-pass-1" },
    });
    expect(reLogin.statusCode).toBe(200);
    const adminish = reLogin.json() as AuthResponse;
    expect(adminish.user.role).toBe("admin");

    // Each user creates a task
    const regTask = await createTaskFor(app, { token: regular.token, title: "reg task" });
    await createTaskFor(app, { token: adminish.token, title: "admin task" });

    // Update + status change → activity entries
    await app.inject({
      method: "PATCH",
      url: API_ROUTES.TASK_BY_ID(regTask.id),
      headers: { authorization: `Bearer ${regular.token}` },
      payload: { status: "done" },
    });

    // Non-admin → 403
    const denied = await app.inject({
      method: "GET",
      url: API_ROUTES.ADMIN_TASKS,
      headers: { authorization: `Bearer ${regular.token}` },
    });
    expect(denied.statusCode).toBe(403);

    // Admin → 200 and sees both
    const adminList = await app.inject({
      method: "GET",
      url: API_ROUTES.ADMIN_TASKS,
      headers: { authorization: `Bearer ${adminish.token}` },
    });
    expect(adminList.statusCode).toBe(200);
    const adminBody = adminList.json() as PaginatedResponse<AdminTask>;
    expect(adminBody.total).toBe(2);
    const emails = adminBody.items.map((t) => t.userEmail).sort();
    expect(emails).toEqual(["boss@example.com", "reg@example.com"]);

    // Activity log records both create + status_changed
    const activitiesRes = await app.inject({
      method: "GET",
      url: API_ROUTES.TASK_ACTIVITIES(regTask.id),
      headers: { authorization: `Bearer ${regular.token}` },
    });
    expect(activitiesRes.statusCode).toBe(200);
    const activities = activitiesRes.json() as TaskActivity[];
    const actions = activities.map((a) => a.action).sort();
    expect(actions).toEqual(["created", "status_changed"]);
  });
});
