import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { getAccount } from "@/lib/account";
import { safeNext } from "@/lib/guest";

export const metadata: Metadata = { title: "Create your account" };

async function Panel({ searchParams }: { searchParams: PageProps<"/sign-up">["searchParams"] }) {
  const [account, params] = await Promise.all([getAccount(), searchParams]);
  const next = safeNext(params.next);
  if (account) redirect(next);
  return <AuthForm mode="sign-up" next={next} />;
}

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <AuthShell>
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-line/40" />}>
        <Panel searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
