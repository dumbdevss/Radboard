import { Suspense, type ReactNode } from "react";
import { AppHeader, AppHeaderSkeleton, AppSidebar, AppSidebarSkeleton } from "@/components/AppHeader";
import { GuestProvider } from "@/components/GuestProvider";
import { getGuest } from "@/lib/session";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <GuestProvider guestPromise={getGuest()}>
      <div className="flex min-h-dvh">
        <Suspense fallback={<AppSidebarSkeleton />}>
          <AppSidebar />
        </Suspense>
        <div className="flex min-w-0 flex-1 flex-col">
          <Suspense fallback={<AppHeaderSkeleton />}>
            <AppHeader />
          </Suspense>
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </GuestProvider>
  );
}
