import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard, DashboardSkeleton } from "@/components/Dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}
