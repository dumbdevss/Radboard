import type { ReactNode } from "react";
import { GuestProvider } from "@/components/GuestProvider";
import { getGuest } from "@/lib/session";

/** The exam screen gets its own full-screen layout, without the app header. */
export default function CbtLayout({ children }: { children: ReactNode }) {
  return <GuestProvider guestPromise={getGuest()}>{children}</GuestProvider>;
}
