"use client";

import { useFormStatus } from "react-dom";
import { signOut } from "@/app/actions";
import { Icon } from "@/components/Icon";

function Submit({ className }: { className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      <Icon name="logout" className="size-4" />
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

/** Signs out on this device. Saved progress stays in the browser for the next sign-in. */
export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <Submit className={className} />
    </form>
  );
}
