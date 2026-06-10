import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { API_ROUTES } from "../src/contract/index.js";
import { getApp, resetDatabase, teardown } from "./helpers/test-app.js";
import { registerUser } from "./helpers/factories.js";

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await teardown();
});

describe("auth", () => {
  it("signs up a user, logs in, and returns the profile via /auth/me", async () => {
    const app = await getApp();

    const signup = await app.inject({
      method: "POST",
      url: API_ROUTES.AUTH_SIGNUP,
      payload: { email: "alice@example.com", password: "secret-pass-1" },
    });
    expect(signup.statusCode).toBe(201);
    const signupBody = signup.json() as { token: string; user: { email: string; role: string } };
    expect(signupBody.token).toBeTruthy();
    expect(signupBody.user.email).toBe("alice@example.com");
    expect(signupBody.user.role).toBe("user");

    const login = await app.inject({
      method: "POST",
      url: API_ROUTES.AUTH_LOGIN,
      payload: { email: "alice@example.com", password: "secret-pass-1" },
    });
    expect(login.statusCode).toBe(200);
    const loginBody = login.json() as { token: string };
    expect(loginBody.token).toBeTruthy();

    const me = await app.inject({
      method: "GET",
      url: API_ROUTES.AUTH_ME,
      headers: { authorization: `Bearer ${loginBody.token}` },
    });
    expect(me.statusCode).toBe(200);
    expect((me.json() as { user: { email: string } }).user.email).toBe("alice@example.com");
  });

  it("rejects login with wrong password and rejects protected routes without a token", async () => {
    const app = await getApp();
    await registerUser(app, { email: "bob@example.com", password: "right-password-1" });

    const badLogin = await app.inject({
      method: "POST",
      url: API_ROUTES.AUTH_LOGIN,
      payload: { email: "bob@example.com", password: "wrong-password" },
    });
    expect(badLogin.statusCode).toBe(401);

    const noToken = await app.inject({ method: "GET", url: API_ROUTES.AUTH_ME });
    expect(noToken.statusCode).toBe(401);

    const garbage = await app.inject({
      method: "GET",
      url: API_ROUTES.AUTH_ME,
      headers: { authorization: "Bearer not-a-real-jwt" },
    });
    expect(garbage.statusCode).toBe(401);
  });
});
