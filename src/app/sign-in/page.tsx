import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { getAccount } from "@/lib/account";
import { safeNext } from "@/lib/guest";

export const metadata: Metadata = { title: "Sign in" };

async function Panel({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const [account, params] = await Promise.all([getAccount(), searchParams]);
  const next = safeNext(params.next);
  if (account) redirect(next);
  return <AuthForm mode="sign-in" next={next} />;
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthShell>
      <Suspense fallback={<div className="h-[520px] animate-pulse rounded-2xl bg-line/40" />}>
        <Panel searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
