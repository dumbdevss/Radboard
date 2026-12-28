"use client";

import Link from "next/link";
import { createContext, use, type ReactNode } from "react";
import type { Guest } from "@/lib/guest";

const GuestContext = createContext<Promise<Guest | null> | null>(null);

/** Hands the signed-in candidate, read on the server, to client components. */
export function GuestProvider({
  guestPromise,
  children,
}: {
  guestPromise: Promise<Guest | null>;
  children: ReactNode;
}) {
  return <GuestContext value={guestPromise}>{children}</GuestContext>;
}

/** The signed-in candidate, or null if signed out. Suspends: render inside <Suspense>. */
export function useGuest(): Guest | null {
  const promise = use(GuestContext);
  if (!promise) throw new Error("useGuest must be used inside <GuestProvider>");
  return use(promise);
}

export function SessionExpired() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-4xl">You&apos;re signed out</h1>
      <p className="mt-3 text-muted">Your session has ended. Sign in again to pick up where you left off.</p>
      <Link href="/sign-in" className="btn-primary mt-8">
        Sign in
      </Link>
    </div>
  );
}
