import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { API_ROUTES, type Task } from "../src/contract/index.js";
import { getApp, resetDatabase, teardown } from "./helpers/test-app.js";
import { createTaskFor, registerUser } from "./helpers/factories.js";

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await teardown();
});

describe("tasks crud + listing", () => {
  it("creates, fetches, patches, lists with filter/search/sort, and deletes a task", async () => {
    const app = await getApp();
    const { token } = await registerUser(app, { email: "owner@example.com" });
    const auth = { authorization: `Bearer ${token}` };

    // Create
    const created = await app.inject({
      method: "POST",
      url: API_ROUTES.TASKS,
      headers: auth,
      payload: {
        title: "Write tests",
        description: "Cover crud + ownership",
        priority: "high",
        status: "todo",
      },
    });
    expect(created.statusCode).toBe(201);
    const createdTask = created.json() as Task;
    expect(createdTask.title).toBe("Write tests");
    expect(createdTask.priority).toBe("high");

    // Seed more for filter/search/sort
    await createTaskFor(app, { token, title: "Buy groceries", priority: "low" });
    await createTaskFor(app, {
      token,
      title: "Ship release",
      priority: "medium",
      status: "in_progress",
    });

    // Get by id
    const got = await app.inject({
      method: "GET",
      url: API_ROUTES.TASK_BY_ID(createdTask.id),
      headers: auth,
    });
    expect(got.statusCode).toBe(200);
    expect((got.json() as Task).id).toBe(createdTask.id);

    // Filter by status
    const inProgress = await app.inject({
      method: "GET",
      url: `${API_ROUTES.TASKS}?status=in_progress`,
      headers: auth,
    });
    expect(inProgress.statusCode).toBe(200);
    const inProgressBody = inProgress.json() as { items: Task[]; total: number };
    expect(inProgressBody.total).toBe(1);
    expect(inProgressBody.items[0].title).toBe("Ship release");

    // Search by title
    const search = await app.inject({
      method: "GET",
      url: `${API_ROUTES.TASKS}?search=groc`,
      headers: auth,
    });
    expect(search.statusCode).toBe(200);
    const searchBody = search.json() as { items: Task[]; total: number };
    expect(searchBody.total).toBe(1);
    expect(searchBody.items[0].title).toBe("Buy groceries");

    // Sort by priority desc — high first
    const sorted = await app.inject({
      method: "GET",
      url: `${API_ROUTES.TASKS}?sortBy=priority&sortOrder=desc`,
      headers: auth,
    });
    expect(sorted.statusCode).toBe(200);
    const sortedBody = sorted.json() as { items: Task[] };
    expect(sortedBody.items.map((t) => t.priority)).toEqual(["high", "medium", "low"]);

    // Patch
    const patched = await app.inject({
      method: "PATCH",
      url: API_ROUTES.TASK_BY_ID(createdTask.id),
      headers: auth,
      payload: { status: "done", title: "Write tests (covered)" },
    });
    expect(patched.statusCode).toBe(200);
    const patchedTask = patched.json() as Task;
    expect(patchedTask.status).toBe("done");
    expect(patchedTask.title).toBe("Write tests (covered)");

    // Delete
    const deleted = await app.inject({
      method: "DELETE",
      url: API_ROUTES.TASK_BY_ID(createdTask.id),
      headers: auth,
    });
    expect(deleted.statusCode).toBe(204);

    const gone = await app.inject({
      method: "GET",
      url: API_ROUTES.TASK_BY_ID(createdTask.id),
      headers: auth,
    });
    expect(gone.statusCode).toBe(404);
  });
});
