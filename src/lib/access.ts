import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paid access, kept in a signed cookie (there is no database yet). The server sets it only after
 * Bachs confirms a completed ₦2,000 checkout; the proxy checks the signature before every CBT page.
 * Access belongs to the browser, not the guest, so ending a guest session keeps it.
 */

export const ACCESS_COOKIE = "rb_access";
/** The checkout this browser started, so a lost redirect can still be confirmed, and a paid link can't be reused elsewhere. */
export const CHECKOUT_COOKIE = "rb_checkout";

const ACCESS_MAX_AGE = 60 * 60 * 24 * 365 * 2;

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
export const accessCookieOptions = { ...base, maxAge: ACCESS_MAX_AGE };
export const checkoutCookieOptions = { ...base, maxAge: 60 * 60 * 24 };

/** At least 32 characters. Rotating it signs everyone out of paid access. */
function secret(): string | null {
  const value = process.env.ACCESS_SECRET;
  return value && value.length >= 32 ? value : null;
}

export const accessConfigured = () => secret() !== null;

const b64url = (text: string) => Buffer.from(text).toString("base64url");
const sign = (payload: string, key: string) => createHmac("sha256", key).update(payload).digest("base64url");

/** Cookie value proving this browser paid for `checkoutId`. */
export function signAccess(checkoutId: string): string {
  const key = secret();
  if (!key) throw new Error("ACCESS_SECRET is not set (needs at least 32 characters).");
  const payload = b64url(JSON.stringify({ c: checkoutId, t: Date.now() }));
  return `${payload}.${sign(payload, key)}`;
}

export function hasAccess(value: string | undefined): boolean {
  const key = secret();
  if (!key || !value) return false;
  const [payload, mac] = value.split(".");
  if (!payload || !mac) return false;
  const expected = Buffer.from(sign(payload, key));
  const given = Buffer.from(mac);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
