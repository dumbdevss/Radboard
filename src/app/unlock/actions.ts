"use server";

import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, CHECKOUT_COOKIE, accessConfigured, checkoutCookieOptions, hasAccess } from "@/lib/access";
import { bachsConfigured, createCheckout } from "@/lib/bachs";
import { GUEST_COOKIE, decodeGuest } from "@/lib/guest";
import { confirmCheckout, destinationFor } from "@/lib/unlock";

/** Public address of this site. Bachs refuses localhost, so local testing needs PUBLIC_BASE_URL set to a tunnel. */
async function siteUrl() {
  const configured = process.env.PUBLIC_BASE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Creates a Bachs hosted checkout for ₦2,000 and sends the candidate to it. */
export async function startCheckout() {
  const store = await cookies();
  const guest = decodeGuest(store.get(GUEST_COOKIE)?.value);
  if (!guest) redirect("/start?next=/unlock");
  if (hasAccess(store.get(ACCESS_COOKIE)?.value)) redirect("/dashboard");
  if (!bachsConfigured() || !accessConfigured()) redirect("/unlock?status=unconfigured");

  const base = await siteUrl();
  let checkoutUrl: string | undefined;
  try {
    const session = await createCheckout({
      reference: `RBU-${guest.id}-${randomUUID().slice(0, 8)}`,
      guestId: guest.id,
      successUrl: `${base}/pay/return`,
      cancelUrl: `${base}/unlock?status=cancelled`,
    });
    store.set(CHECKOUT_COOKIE, session.checkout_id, checkoutCookieOptions);
    checkoutUrl = session.checkout_url;
  } catch (error) {
    console.error("[bachs] could not create checkout", error);
  }
  redirect(checkoutUrl ?? "/unlock?status=error");
}

/** "I've paid": re-checks the checkout this browser started, for when the redirect back was lost. */
export async function checkPayment() {
  const store = await cookies();
  const id = store.get(CHECKOUT_COOKIE)?.value;
  if (!id) redirect("/unlock?status=mismatch");
  redirect(destinationFor(await confirmCheckout(id)));
}
