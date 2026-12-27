/**
 * Guest identity, stored in a cookie. The cookie is the login: whoever holds it
 * is that guest. Shared by the proxy, server code and server actions.
 */

export const GUEST_COOKIE = "rb_guest";
/** One year. The proxy pushes the expiry forward on every visit. */
export const GUEST_MAX_AGE = 60 * 60 * 24 * 365;

export interface Guest {
  /** Candidate number, e.g. RB-7K3Q-92HD. Also the key for this guest's saved progress. */
  id: string;
  name: string;
  /** Epoch milliseconds. */
  createdAt: number;
}

export const guestCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: GUEST_MAX_AGE,
};

// Crockford base32 without look-alikes (no I, L, O, U).
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function newCandidateId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `RB-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

export function cleanName(raw: unknown): string {
  const name = String(raw ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
  return name || "Guest candidate";
}

function toBase64Url(text: string) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeGuest(guest: Guest): string {
  return toBase64Url(JSON.stringify(guest));
}

export function decodeGuest(value: string | undefined): Guest | null {
  if (!value) return null;
  try {
    const data = JSON.parse(fromBase64Url(value));
    if (
      typeof data?.id === "string" &&
      /^RB-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(data.id) &&
      typeof data.name === "string" &&
      typeof data.createdAt === "number"
    ) {
      return { id: data.id, name: cleanName(data.name), createdAt: data.createdAt };
    }
  } catch {
    // Malformed cookie: treat as signed out.
  }
  return null;
}

/** Only allow redirects back into this site. */
export function safeNext(raw: unknown, fallback = "/dashboard"): string {
  const next = typeof raw === "string" ? raw : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}
