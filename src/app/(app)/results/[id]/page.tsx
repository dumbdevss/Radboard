import type { Metadata } from "next";
import { Suspense } from "react";
import { ResultsSkeleton, ResultsView } from "@/components/ResultsView";

export const metadata: Metadata = { title: "Results" };

async function Results({ params }: { params: PageProps<"/results/[id]">["params"] }) {
  const { id } = await params;
  return <ResultsView id={id} />;
}

export default function ResultsPage({ params }: PageProps<"/results/[id]">) {
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <Results params={params} />
    </Suspense>
  );
}
