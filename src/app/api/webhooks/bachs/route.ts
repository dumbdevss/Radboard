import { verifyWebhook } from "@/lib/bachs";

/**
 * Bachs webhook endpoint (add it in the Bachs Developer Portal > Webhooks).
 * Access is granted in the paying browser by /pay/return, because there is no database to record it
 * against; this endpoint verifies each event and logs it for reconciliation. When accounts and a
 * database arrive, fulfil from `collection.succeeded` here (deduplicate on event.id).
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const event = verifyWebhook(raw, request.headers);
  if (!event) return Response.json({ error: "Invalid signature" }, { status: 400 });

  const data = event.data ?? {};
  console.info("[bachs] webhook", event.type, event.id, {
    checkout_id: data.checkout_id,
    reference: data.reference,
    status: data.status,
    amount: data.amount,
    currency: data.currency,
  });
  return Response.json({ received: true });
}
