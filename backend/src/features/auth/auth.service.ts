import bcrypt from "bcryptjs";
import type { AuthResponse, AuthUser, LoginInput, SignupInput } from "../../contract/index.js";
import { config } from "../../config.js";
import { AuthError, ConflictError } from "../../infra/errors.js";
import { findUserByEmail, insertUser, type UserRow } from "./auth.repo.js";
import { signAccessToken } from "./jwt.js";

function toAuthUser(row: UserRow): AuthUser {
  return { id: row.id, email: row.email, role: row.role };
}

async function buildAuthResponse(row: UserRow): Promise<AuthResponse> {
  const user = toAuthUser(row);
  const token = await signAccessToken({ sub: user.id, email: user.email, role: user.role });
  return { token, user };
}

export async function signupUser(input: SignupInput): Promise<AuthResponse> {
  const existing = await findUserByEmail(input.email);
  if (existing) throw new ConflictError("Email already registered");
  const passwordHash = await bcrypt.hash(input.password, config.bcryptRounds);
  const row = await insertUser({ email: input.email, passwordHash });
  return buildAuthResponse(row);
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const row = await findUserByEmail(input.email);
  if (!row) throw new AuthError("Invalid email or password");
  const ok = await bcrypt.compare(input.password, row.password_hash);
  if (!ok) throw new AuthError("Invalid email or password");
  return buildAuthResponse(row);
}

export function rowToAuthUser(row: UserRow): AuthUser {
  return toAuthUser(row);
}
