import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { API_ROUTES, type PaginatedResponse, type Task } from "../src/contract/index.js";
import { getApp, resetDatabase, teardown } from "./helpers/test-app.js";
import { createTaskFor, registerUser } from "./helpers/factories.js";

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await teardown();
});

describe("task ownership", () => {
  it("hides one user's tasks from another and refuses cross-user reads/updates/deletes", async () => {
    const app = await getApp();
    const alice = await registerUser(app, { email: "alice2@example.com" });
    const bob = await registerUser(app, { email: "bob2@example.com" });

    const aliceTask = await createTaskFor(app, {
      token: alice.token,
      title: "Alice's secret",
    });

    const bobAuth = { authorization: `Bearer ${bob.token}` };

    const bobList = await app.inject({
      method: "GET",
      url: API_ROUTES.TASKS,
      headers: bobAuth,
    });
    expect(bobList.statusCode).toBe(200);
    expect((bobList.json() as PaginatedResponse<Task>).total).toBe(0);

    const bobGet = await app.inject({
      method: "GET",
      url: API_ROUTES.TASK_BY_ID(aliceTask.id),
      headers: bobAuth,
    });
    expect(bobGet.statusCode).toBe(404);

    const bobPatch = await app.inject({
      method: "PATCH",
      url: API_ROUTES.TASK_BY_ID(aliceTask.id),
      headers: bobAuth,
      payload: { title: "hijacked" },
    });
    expect(bobPatch.statusCode).toBe(404);

    const bobDelete = await app.inject({
      method: "DELETE",
      url: API_ROUTES.TASK_BY_ID(aliceTask.id),
      headers: bobAuth,
    });
    expect(bobDelete.statusCode).toBe(404);

    // Alice still has her task untouched
    const aliceGet = await app.inject({
      method: "GET",
      url: API_ROUTES.TASK_BY_ID(aliceTask.id),
      headers: { authorization: `Bearer ${alice.token}` },
    });
    expect(aliceGet.statusCode).toBe(200);
    expect((aliceGet.json() as Task).title).toBe("Alice's secret");
  });
});
