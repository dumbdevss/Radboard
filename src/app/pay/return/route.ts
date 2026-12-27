import { NextResponse, type NextRequest } from "next/server";
import { CHECKOUT_COOKIE } from "@/lib/access";
import { confirmCheckout, destinationFor } from "@/lib/unlock";

/**
 * Bachs sends the candidate here after checkout, with ?checkout_id=… appended.
 * The redirect proves nothing on its own: confirmCheckout asks Bachs for the real status.
 */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("checkout_id") ?? request.cookies.get(CHECKOUT_COOKIE)?.value ?? "";
  const result = await confirmCheckout(id);
  return NextResponse.redirect(new URL(destinationFor(result), request.url), 303);
}
