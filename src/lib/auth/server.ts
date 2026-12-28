import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

/**
 * Neon Auth (Neon's hosted Better Auth). Accounts live in the `neon_auth` schema of the Neon database.
 * Created lazily so the site still builds and shows a clear message while the env vars are missing.
 */
type NeonAuth = ReturnType<typeof createNeonAuth>;
let instance: NeonAuth | undefined;

export const authConfigured = () =>
  !!process.env.NEON_AUTH_BASE_URL && (process.env.NEON_AUTH_COOKIE_SECRET?.length ?? 0) >= 32;

export function getAuth(): NeonAuth {
  if (!authConfigured()) throw new Error("Neon Auth is not configured: set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET (32+ characters)");
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
    logLevel: "warn",
  });
  return instance;
}
