"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { createSession, type ExamConfig, type History } from "@/lib/exam";
import { startSession } from "@/lib/store";

export { baseConfig } from "@/lib/plans";

/**
 * Starts a paper and opens the exam screen. If an unfinished paper exists,
 * asks before replacing it. Render `dialog` somewhere in the component.
 */
export function useLaunchExam(guestId: string, history: History, hasActive: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<ExamConfig | null>(null);

  const go = (config: ExamConfig) => {
    const session = createSession(config, history);
    if (!session) return false;
    startSession(guestId, session);
    router.push("/exam");
    return true;
  };

  const launch = (config: ExamConfig) => {
    if (hasActive) setPending(config);
    else go(config);
  };

  const dialog = (
    <ConfirmDialog
      open={pending !== null}
      onClose={() => setPending(null)}
      title="Replace your unfinished paper?"
      confirmLabel="Start new paper"
      tone="danger"
      onConfirm={() => {
        if (pending) go(pending);
        setPending(null);
      }}
    >
      You have a paper in progress. Starting a new one discards it without a score.
    </ConfirmDialog>
  );

  return { launch, dialog };
}
