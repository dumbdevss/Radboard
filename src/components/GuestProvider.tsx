"use client";

import Link from "next/link";
import { createContext, use, type ReactNode } from "react";
import type { Guest } from "@/lib/guest";

const GuestContext = createContext<Promise<Guest | null> | null>(null);

/** Hands the guest read from the cookie on the server to client components. */
export function GuestProvider({
  guestPromise,
  children,
}: {
  guestPromise: Promise<Guest | null>;
  children: ReactNode;
}) {
  return <GuestContext value={guestPromise}>{children}</GuestContext>;
}

/** The signed-in guest, or null if the cookie is gone. Suspends: render inside <Suspense>. */
export function useGuest(): Guest | null {
  const promise = use(GuestContext);
  if (!promise) throw new Error("useGuest must be used inside <GuestProvider>");
  return use(promise);
}

export function SessionExpired() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-4xl">Your session has ended</h1>
      <p className="mt-3 text-muted">
        We couldn&apos;t find your guest cookie in this browser. Start a new guest session to continue.
      </p>
      <Link href="/start" className="btn-primary mt-8">
        Start a guest session
      </Link>
    </div>
  );
}
