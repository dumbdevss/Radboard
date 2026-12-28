import { NextResponse, type NextRequest } from "next/server";
import { getAccount } from "@/lib/account";
import { confirmCheckout, destinationFor, latestCheckoutId } from "@/lib/unlock";

/**
 * Bachs sends the candidate here after checkout, with ?checkout_id=… appended.
 * The redirect proves nothing on its own: confirmCheckout asks Bachs for the real status and only
 * accepts a checkout this account started.
 */
export async function GET(request: NextRequest) {
  const account = await getAccount();
  if (!account) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", "/unlock");
    return NextResponse.redirect(url, 303);
  }
  if (account.paid) return NextResponse.redirect(new URL("/dashboard?unlocked=1", request.url), 303);

  const id = request.nextUrl.searchParams.get("checkout_id") || (await latestCheckoutId(account.userId)) || "";
  const result = await confirmCheckout(id, account.userId);
  return NextResponse.redirect(new URL(destinationFor(result), request.url), 303);
}
