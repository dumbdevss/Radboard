import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamLoading, ExamRunner } from "@/components/ExamRunner";

export const metadata: Metadata = { title: "Exam in progress" };

export default function ExamPage() {
  return (
    <Suspense fallback={<ExamLoading />}>
      <ExamRunner />
    </Suspense>
  );
}
