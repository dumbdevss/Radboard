import { verifyWebhook } from "@/lib/bachs";
import { query } from "@/lib/db";
import { confirmCheckout } from "@/lib/unlock";

const FULFIL_EVENTS = new Set(["collection.succeeded", "checkout.completed", "collection.failed", "checkout.expired"]);

const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

/** Finds the checkout an event is about: by checkout id, else by our payment reference. */
async function checkoutIdOf(data: Record<string, unknown>, type: string): Promise<string | undefined> {
  const nested = (data.checkout ?? data.checkout_session) as Record<string, unknown> | undefined;
  const direct = str(data.checkout_id) ?? str(nested?.id) ?? str(nested?.checkout_id) ?? (type.startsWith("checkout.") ? str(data.id) : undefined);
  if (direct) return direct;
  const reference = str(data.reference);
  if (!reference) return undefined;
  const [row] = await query<{ checkout_id: string }>("select checkout_id from payment where reference = $1", [reference]);
  return row?.checkout_id;
}

/**
 * Bachs webhook endpoint (Bachs Developer Portal > Webhooks → https://<site>/api/webhooks/bachs).
 * Verifies the signature, then re-fetches the checkout from Bachs and unlocks the account that
 * started it, so access is granted even if the candidate never makes it back to /pay/return.
 * Errors return 500 so Bachs retries; unknown or unrelated events are acknowledged.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const event = verifyWebhook(raw, request.headers);
  if (!event) return Response.json({ error: "Invalid signature" }, { status: 400 });

  const data = event.data ?? {};
  if (!FULFIL_EVENTS.has(event.type)) return Response.json({ received: true });

  try {
    const checkoutId = await checkoutIdOf(data, event.type);
    if (!checkoutId) {
      console.warn("[bachs] webhook without a known checkout", event.type, event.id);
      return Response.json({ received: true });
    }
    const result = await confirmCheckout(checkoutId);
    console.info("[bachs] webhook", event.type, event.id, checkoutId, "→", result);
    if (result === "error") return Response.json({ error: "Temporary failure" }, { status: 500 });
    return Response.json({ received: true, result });
  } catch (error) {
    console.error("[bachs] webhook handling failed", event.type, event.id, error);
    return Response.json({ error: "Temporary failure" }, { status: 500 });
  }
}
