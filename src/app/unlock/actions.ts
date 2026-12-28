"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAccount } from "@/lib/account";
import { bachsConfigured, createCheckout } from "@/lib/bachs";
import { site } from "@/lib/site";
import { confirmCheckout, destinationFor, latestCheckoutId, recordCheckout } from "@/lib/unlock";

/** Public address of this site. Bachs refuses localhost, so local testing needs PUBLIC_BASE_URL set to a tunnel. */
async function siteUrl() {
  const configured = process.env.PUBLIC_BASE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Creates a Bachs hosted checkout for ₦2,000, records it against the account, and sends the candidate to it. */
export async function startCheckout() {
  const account = await getAccount();
  if (!account) redirect("/sign-in?next=/unlock");
  if (account.paid) redirect("/dashboard");
  if (!bachsConfigured()) redirect("/unlock?status=unconfigured");

  const base = await siteUrl();
  const reference = `RBU-${account.candidateNumber}-${randomUUID().slice(0, 8)}`;
  let checkoutUrl: string | undefined;
  try {
    const session = await createCheckout({
      reference,
      userId: account.userId,
      candidate: account.candidateNumber,
      successUrl: `${base}/pay/return`,
      cancelUrl: `${base}/unlock?status=cancelled`,
    });
    await recordCheckout({
      checkoutId: session.checkout_id,
      userId: account.userId,
      reference,
      amount: site.price.amount,
      currency: site.price.currency,
    });
    checkoutUrl = session.checkout_url;
  } catch (error) {
    console.error("[bachs] could not create checkout", error);
  }
  redirect(checkoutUrl ?? "/unlock?status=error");
}

/** "I've paid": re-checks the account's latest checkout, for when the redirect back was lost. */
export async function checkPayment() {
  const account = await getAccount();
  if (!account) redirect("/sign-in?next=/unlock");
  if (account.paid) redirect("/dashboard");
  const id = await latestCheckoutId(account.userId);
  if (!id) redirect("/unlock?status=mismatch");
  redirect(destinationFor(await confirmCheckout(id, account.userId)));
}
