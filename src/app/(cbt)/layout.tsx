import { Suspense, type ReactNode } from "react";
import { GuestProvider } from "@/components/GuestProvider";
import { PaidGate } from "@/components/PaidGate";
import { getGuest } from "@/lib/session";

/** The exam screen gets its own full-screen layout, without the app header. */
export default function CbtLayout({ children }: { children: ReactNode }) {
  return (
    <GuestProvider guestPromise={getGuest()}>
      <Suspense fallback={<div className="min-h-dvh animate-pulse bg-surface-2/40" />}>
        <PaidGate>{children}</PaidGate>
      </Suspense>
    </GuestProvider>
  );
}
