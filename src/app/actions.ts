"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  GUEST_COOKIE,
  cleanName,
  encodeGuest,
  guestCookieOptions,
  newCandidateId,
  safeNext,
} from "@/lib/guest";

/** Creates a new guest session: a fresh candidate number saved in a cookie. */
export async function startGuestSession(formData: FormData) {
  const guest = {
    id: newCandidateId(),
    name: cleanName(formData.get("name")),
    createdAt: Date.now(),
  };
  const store = await cookies();
  store.set(GUEST_COOKIE, encodeGuest(guest), guestCookieOptions);
  redirect(safeNext(formData.get("next")));
}

/** Signs the guest out by removing the cookie. The client erases local progress first. */
export async function endGuestSession() {
  const store = await cookies();
  store.delete(GUEST_COOKIE);
  redirect("/");
}
