import "server-only";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, CHECKOUT_COOKIE, accessCookieOptions, signAccess } from "./access";
import { getCheckout, outcomeOf, type Outcome } from "./bachs";

export type UnlockResult = Outcome | "mismatch" | "error";

/**
 * Asks Bachs for the checkout and, if it is paid, grants access to this browser.
 * Only the checkout this browser started counts: a paid checkout id shared as a link unlocks nothing.
 * Call from a server action or route handler (it sets cookies).
 */
export async function confirmCheckout(checkoutId: string): Promise<UnlockResult> {
  const store = await cookies();
  if (!checkoutId || store.get(CHECKOUT_COOKIE)?.value !== checkoutId) return "mismatch";

  let outcome: Outcome;
  try {
    outcome = outcomeOf(await getCheckout(checkoutId));
  } catch (error) {
    console.error("[bachs] could not fetch checkout", checkoutId, error);
    return "error";
  }

  if (outcome === "paid") {
    store.set(ACCESS_COOKIE, signAccess(checkoutId), accessCookieOptions);
    store.delete(CHECKOUT_COOKIE);
  }
  return outcome;
}

/** Where to send the candidate after a check. */
export const destinationFor = (result: UnlockResult) => (result === "paid" ? "/dashboard?unlocked=1" : `/unlock?status=${result}`);
