"use client";

import { useState, useTransition } from "react";
import { endGuestSession } from "@/app/actions";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Icon } from "@/components/Icon";
import type { Guest } from "@/lib/guest";
import { eraseGuest } from "@/lib/store";

export function EndSessionButton({ guest, className }: { guest: Guest; className?: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Icon name="logout" className="size-4" />
        End session
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="End this guest session?"
        confirmLabel="End session and erase"
        tone="danger"
        busy={pending}
        onConfirm={() =>
          startTransition(async () => {
            eraseGuest(guest.id);
            await endGuestSession();
          })
        }
      >
        Your progress is tied to candidate number{" "}
        <span className="font-mono font-semibold text-ink">{guest.id}</span>. Ending the session removes the
        cookie and erases your exam history from this browser. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}
