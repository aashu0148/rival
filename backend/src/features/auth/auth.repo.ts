import { pool } from "../../infra/db.js";
import type { UserRole } from "../../contract/index.js";

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>(
    "SELECT id, email, password_hash, role, created_at FROM users WHERE email = $1",
    [email]
  );
  return rows[0] ?? null;
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>(
    "SELECT id, email, password_hash, role, created_at FROM users WHERE id = $1",
    [id]
  );
  return rows[0] ?? null;
}

export async function insertUser(args: {
  email: string;
  passwordHash: string;
  role?: UserRole;
}): Promise<UserRow> {
  const { rows } = await pool.query<UserRow>(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, COALESCE($3::user_role, 'user'))
     RETURNING id, email, password_hash, role, created_at`,
    [args.email, args.passwordHash, args.role ?? null]
  );
  return rows[0];
}
