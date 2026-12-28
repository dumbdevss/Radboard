import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, getAuth } from "@/lib/auth/server";

/**
 * Signed-in pages. Neon Auth's middleware checks (and refreshes) the session and sends signed-out
 * visitors to /sign-in; we add ?next= so they come back to the page they wanted.
 * Paid access is checked in the (app) and (cbt) layouts, which read the account from the database.
 */
let neonMiddleware: ((request: NextRequest) => Promise<NextResponse>) | undefined;

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const next = pathname + search;

  if (!authConfigured()) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }

  neonMiddleware ??= getAuth().middleware({ loginUrl: "/sign-in" });
  const response = await neonMiddleware(request);

  const location = response.headers.get("location");
  if (location) {
    const url = new URL(location, request.url);
    if (url.origin === request.nextUrl.origin && url.pathname === "/sign-in" && !url.searchParams.has("next")) {
      url.searchParams.set("next", next);
      response.headers.set("location", url.toString());
    }
  }
  return response;
}

export const config = {
  matcher: ["/dashboard", "/setup", "/exam", "/results/:path*", "/unlock"],
};
