import "server-only";
import { cookies } from "next/headers";
import { GUEST_COOKIE, decodeGuest, type Guest } from "./guest";

/** The guest whose cookie came with this request, or null. Request-time: call it inside <Suspense>. */
export async function getGuest(): Promise<Guest | null> {
  const store = await cookies();
  return decodeGuest(store.get(GUEST_COOKIE)?.value);
}
