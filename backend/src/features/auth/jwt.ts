import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "../../contract/index.js";
import { config } from "../../config.js";
import { AuthError } from "../../infra/errors.js";

const secretKey = new TextEncoder().encode(config.jwtSecret);
const ISSUER = "rival-backend";
const AUDIENCE = "rival-frontend";

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export async function signAccessToken(payload: JwtPayload): Promise<string> {
  return await new SignJWT({ email: payload.email, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(config.jwtExpiresIn)
    .sign(secretKey);
}

export async function verifyAccessToken(token: string): Promise<JwtPayload> {
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.role !== "string") {
      throw new AuthError("Invalid token");
    }
    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role as UserRole,
    };
  } catch {
    throw new AuthError("Invalid or expired token");
  }
}
