import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamSetup } from "@/components/ExamSetup";

export const metadata: Metadata = { title: "Set your paper" };

async function Setup({ searchParams }: { searchParams: PageProps<"/setup">["searchParams"] }) {
  const { topic, subject, plan } = await searchParams;
  return (
    <ExamSetup
      initialTopic={typeof topic === "string" ? topic : undefined}
      initialSubject={typeof subject === "string" ? subject : undefined}
      initialPlan={typeof plan === "string" ? plan : undefined}
    />
  );
}

export default function SetupPage({ searchParams }: PageProps<"/setup">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[70vh] max-w-6xl animate-pulse px-8 py-12"><div className="h-full rounded-2xl bg-line/40" /></div>}>
      <Setup searchParams={searchParams} />
    </Suspense>
  );
}
