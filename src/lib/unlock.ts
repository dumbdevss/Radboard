import "server-only";
import { getCheckout, outcomeOf, type CheckoutSession, type Outcome } from "./bachs";
import { query, transaction } from "./db";

export type UnlockResult = Outcome | "mismatch" | "error";

interface PaymentRow {
  checkout_id: string;
  user_id: string;
  status: string;
}

/** Records a checkout we just created for this account. */
export async function recordCheckout(input: { checkoutId: string; userId: string; reference: string; amount: string; currency: string }) {
  await query(
    `insert into payment (checkout_id, user_id, reference, amount, currency)
     values ($1, $2, $3, $4, $5) on conflict (checkout_id) do nothing`,
    [input.checkoutId, input.userId, input.reference, input.amount, input.currency],
  );
}

/** The account's most recent checkout, for "I've paid, check my payment". */
export async function latestCheckoutId(userId: string): Promise<string | null> {
  const [row] = await query<{ checkout_id: string }>(
    "select checkout_id from payment where user_id = $1 order by created_at desc limit 1",
    [userId],
  );
  return row?.checkout_id ?? null;
}

export async function findPayment(checkoutId: string): Promise<PaymentRow | null> {
  const [row] = await query<PaymentRow>("select checkout_id, user_id, status from payment where checkout_id = $1", [checkoutId]);
  return row ?? null;
}

/** Saves the outcome; on "paid", unlocks the account too (once, in one transaction). */
async function applyOutcome(payment: PaymentRow, outcome: Outcome) {
  if (outcome === "paid") {
    await transaction(async (db) => {
      await db.query(
        `update payment set status = 'paid', paid_at = coalesce(paid_at, now()), updated_at = now() where checkout_id = $1`,
        [payment.checkout_id],
      );
      await db.query(
        `update candidate set paid_at = now(), paid_checkout_id = $2 where user_id = $1 and paid_at is null`,
        [payment.user_id, payment.checkout_id],
      );
    });
  } else if (payment.status !== "paid" && payment.status !== outcome) {
    await query(`update payment set status = $2, updated_at = now() where checkout_id = $1 and status <> 'paid'`, [
      payment.checkout_id,
      outcome,
    ]);
  }
}

/**
 * Asks Bachs for the checkout and, if it is paid, unlocks the account that started it.
 * With `userId`, only that account's own checkout counts: a paid checkout id shared as a link unlocks
 * nobody else. The webhook passes no userId and fulfils whichever account the checkout belongs to.
 */
export async function confirmCheckout(checkoutId: string, userId?: string): Promise<UnlockResult> {
  let payment: PaymentRow | null;
  try {
    payment = checkoutId ? await findPayment(checkoutId) : null;
  } catch (error) {
    console.error("[unlock] could not read payment", checkoutId, error);
    return "error";
  }
  if (!payment || (userId && payment.user_id !== userId)) return "mismatch";
  if (payment.status === "paid") return "paid";

  let session: CheckoutSession;
  try {
    session = await getCheckout(checkoutId);
  } catch (error) {
    console.error("[bachs] could not fetch checkout", checkoutId, error);
    return "error";
  }

  const outcome = outcomeOf(session, payment.user_id);
  try {
    await applyOutcome(payment, outcome);
  } catch (error) {
    console.error("[unlock] could not save payment outcome", checkoutId, outcome, error);
    return "error";
  }
  return outcome;
}

/** Where to send the candidate after a check. */
export const destinationFor = (result: UnlockResult) => (result === "paid" ? "/dashboard?unlocked=1" : `/unlock?status=${result}`);
