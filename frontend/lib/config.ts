const DEFAULT_API_BASE_URL = "http://localhost:4000";

const rawApiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL;

export const config = {
  apiBaseUrl: rawApiBase.replace(/\/$/, ""),
} as const;

export type AppConfig = typeof config;
