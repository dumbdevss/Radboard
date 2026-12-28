import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { site } from "./site";

/**
 * Minimal Bachs client: hosted checkout sessions and webhook signatures.
 * Docs: https://docs.bachs.io (checkout sessions, webhooks).
 *
 * Environment:
 *   BACHS_SECRET_KEY      sk_sandbox_… or sk_live_… (the prefix picks the API host)
 *   BACHS_WEBHOOK_SECRET  signing secret of the webhook endpoint (optional; only the webhook route needs it)
 */

/** Marks our checkouts, so a checkout for anything else can never unlock the CBT. */
export const PRODUCT = "cbt-unlock";

const secretKey = () => process.env.BACHS_SECRET_KEY ?? "";
export const bachsConfigured = () => /^sk_(sandbox|live)_/.test(secretKey());
export const bachsMode = () => (secretKey().startsWith("sk_live_") ? "live" : "sandbox");
const apiBase = () => (bachsMode() === "live" ? "https://api.bachs.io" : "https://sandbox-api.bachs.io");

export class BachsError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${apiBase()}${path}`, {
    ...init,
    cache: "no-store",
    headers: { Authorization: `Bearer ${secretKey()}`, "Content-Type": "application/json", ...init.headers },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.error?.message ?? body?.message ?? `Bachs request failed (${res.status})`;
    throw new BachsError(res.status, message);
  }
  return body as T;
}

export interface CheckoutSession {
  checkout_id: string;
  checkout_url?: string;
  /** open, completed, expired, cancelled */
  status: string;
  /** requires_payment_method, requires_confirmation, requires_action, processing, succeeded, failed, canceled */
  payment_status?: string;
  amount?: string;
  currency?: string;
  reference?: string;
  metadata?: Record<string, string> | null;
  charge?: { status?: string } | null;
}

export function createCheckout(input: { reference: string; userId: string; candidate: string; successUrl: string; cancelUrl: string }) {
  return call<CheckoutSession>("/v1/checkout-sessions", {
    method: "POST",
    headers: { "Idempotency-Key": randomUUID() },
    body: JSON.stringify({
      pricing: { currency: site.price.currency, amount: site.price.amount },
      reference: input.reference,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      expires_in_minutes: 60,
      metadata: { product: PRODUCT, user_id: input.userId, candidate: input.candidate },
    }),
  });
}

export const isCheckoutId = (id: string) => /^[A-Za-z0-9_-]{1,128}$/.test(id);

export function getCheckout(id: string) {
  if (!isCheckoutId(id)) throw new BachsError(400, "Invalid checkout id");
  return call<CheckoutSession>(`/v1/checkout-sessions/${encodeURIComponent(id)}`);
}

export type Outcome = "paid" | "pending" | "failed" | "expired" | "open";

/**
 * Paid means completed, succeeded, our product, at least the full price in naira and, when userId is
 * given, started by that account (its id is in the checkout metadata).
 */
export function outcomeOf(s: CheckoutSession, userId?: string): Outcome {
  if (userId && s.metadata?.user_id !== userId) return "open";
  const chargeOk = !s.charge?.status || ["succeeded", "accepted", "overpaid"].includes(s.charge.status);
  const amountOk = s.currency === site.price.currency && Number(s.amount) >= Number(site.price.amount);
  if (s.status === "completed" && s.payment_status === "succeeded" && chargeOk && amountOk && s.metadata?.product === PRODUCT) return "paid";
  if (s.status === "expired" || s.status === "cancelled") return "expired";
  if (s.payment_status === "failed") return "failed";
  if (["processing", "requires_action", "requires_confirmation"].includes(s.payment_status ?? "")) return "pending";
  return "open";
}

export interface WebhookEvent {
  id: string;
  type: string;
  created_at?: string;
  data: Record<string, unknown>;
}

const TOLERANCE_SECONDS = 300;

/**
 * Checks X-Bachs-Signature-V2 ("t=…,v1=…", any v1 may match during secret rotation), falling back to
 * X-Bachs-Timestamp + X-Bachs-Signature. The signature is HMAC-SHA256 (hex) of "{timestamp}.{raw body}".
 * Returns the parsed event, or null when the signature, timestamp or secret is missing or wrong.
 */
export function verifyWebhook(rawBody: string, headers: Headers): WebhookEvent | null {
  const secret = process.env.BACHS_WEBHOOK_SECRET;
  if (!secret) return null;

  let timestamp = headers.get("x-bachs-timestamp") ?? "";
  let signatures: string[] = [];
  const v2 = headers.get("x-bachs-signature-v2");
  if (v2) {
    for (const part of v2.split(",")) {
      const [k, v] = part.trim().split("=");
      if (k === "t") timestamp = v;
      if (k === "v1" && v) signatures.push(v);
    }
  } else {
    const v1 = headers.get("x-bachs-signature");
    if (v1) signatures = [v1];
  }

  const t = Number(timestamp);
  if (!signatures.length || !Number.isFinite(t) || Math.abs(Date.now() / 1000 - t) > TOLERANCE_SECONDS) return null;

  const expected = Buffer.from(createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex"));
  const valid = signatures.some((sig) => {
    const given = Buffer.from(sig);
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  if (!valid) return null;

  try {
    return JSON.parse(rawBody) as WebhookEvent;
  } catch {
    return null;
  }
}
