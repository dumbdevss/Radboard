import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, hasAccess } from "@/lib/access";
import { GUEST_COOKIE, decodeGuest, guestCookieOptions } from "@/lib/guest";

/**
 * Guest pages need a guest cookie: without one, send the visitor to /start and bring them back
 * afterwards. CBT pages also need paid access: without it, send them to /unlock to pay.
 * An active guest's cookie expiry is pushed forward on every visit.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const value = request.cookies.get(GUEST_COOKIE)?.value;

  if (!decodeGuest(value)) {
    const url = new URL("/start", request.url);
    url.searchParams.set("next", pathname + search);
    const response = NextResponse.redirect(url);
    if (value) response.cookies.delete(GUEST_COOKIE);
    return response;
  }

  const paid = hasAccess(request.cookies.get(ACCESS_COOKIE)?.value);
  let response: NextResponse;
  if (pathname === "/unlock" && paid) {
    response = NextResponse.redirect(new URL("/dashboard", request.url));
  } else if (pathname !== "/unlock" && !paid) {
    const url = new URL("/unlock", request.url);
    url.searchParams.set("next", pathname + search);
    response = NextResponse.redirect(url);
  } else {
    response = NextResponse.next();
  }
  response.cookies.set(GUEST_COOKIE, value!, guestCookieOptions);
  return response;
}

export const config = {
  matcher: ["/dashboard", "/setup", "/exam", "/results/:path*", "/unlock"],
};
