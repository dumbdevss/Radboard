import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getAccount } from "@/lib/account";

/**
 * Renders the CBT only for signed-in accounts that have paid; others go to sign-in or /unlock.
 * Reads the session and the database: render inside <Suspense>.
 */
export async function PaidGate({ children }: { children: ReactNode }) {
  const account = await getAccount();
  if (!account) redirect("/sign-in");
  if (!account.paid) redirect("/unlock");
  return children;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-5 py-8 sm:px-8">
      <div className="h-40 animate-pulse rounded-[1.75rem] bg-line/40" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-28 animate-pulse rounded-2xl bg-line/40" />
        <div className="h-28 animate-pulse rounded-2xl bg-line/40" />
        <div className="h-28 animate-pulse rounded-2xl bg-line/40" />
      </div>
    </div>
  );
}
