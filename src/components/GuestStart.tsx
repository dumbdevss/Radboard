"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { startGuestSession } from "@/app/actions";
import { Glyph } from "@/components/Glyph";
import { Icon } from "@/components/Icon";
import type { Guest } from "@/lib/guest";
import { eraseGuest } from "@/lib/store";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full py-3.5 text-[15px]" disabled={pending}>
      {pending ? "Creating your session…" : label}
      {!pending && <Icon name="arrowRight" className="size-4" strokeWidth={2.25} />}
    </button>
  );
}

function CandidateCard({ name, id }: { name: string; id?: string }) {
  return (
    <div className="sky relative overflow-hidden rounded-2xl p-5 shadow-[0_24px_48px_-28px_rgb(46_43_48/.5)]">
      <div className="relative flex items-start justify-between">
        <p className="rounded-lg bg-white/80 px-2.5 py-1 text-xs text-ink-2 dark:bg-white/10">Candidate pass · Guest</p>
        <span className="tile size-9 shadow-none" style={{ transform: "rotate(6deg)" }}>
          <Glyph name="shield" className="size-5" />
        </span>
      </div>
      <p className="relative mt-6 truncate text-3xl font-medium tracking-tight">{name || "Guest candidate"}</p>
      <div className="relative mt-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted">Candidate no.</p>
          <p className="mt-0.5 font-mono text-base font-medium tracking-wider">{id ?? "RB-····-····"}</p>
        </div>
        <p className="text-right text-xs leading-relaxed text-muted">
          Stored in
          <br />
          this browser
        </p>
      </div>
    </div>
  );
}

export function GuestStart({ guest, next }: { guest: Guest | null; next: string }) {
  const [name, setName] = useState("");
  const [replacing, setReplacing] = useState(false);

  if (guest && !replacing) {
    return (
      <div className="rise">
        <p className="inline-block rounded-lg bg-surface-2 px-3 py-1.5 text-sm text-ink-2">Welcome back</p>
        <h1 className="mt-4 text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">You&apos;re Already Signed In</h1>
        <p className="mt-3 text-muted">This browser holds your guest session. Pick up where you left off.</p>
        <div className="mt-8">
          <CandidateCard name={guest.name} id={guest.id} />
        </div>
        <Link href={next} className="btn-primary mt-6 w-full py-3.5 text-[15px]">
          Continue as {guest.name}
          <Icon name="arrowRight" className="size-4" strokeWidth={2.25} />
        </Link>
        <button
          type="button"
          onClick={() => setReplacing(true)}
          className="mt-4 w-full text-center text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Not you? Start a new guest session
        </button>
      </div>
    );
  }

  return (
    <div className="rise">
      <p className="inline-block rounded-lg bg-surface-2 px-3 py-1.5 text-sm text-ink-2">Guest session</p>
      <h1 className="mt-4 text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">Get Your Candidate Pass</h1>
      <p className="mt-3 text-muted">
        No email or password. We&apos;ll save a cookie in this browser, and that cookie is your login.
      </p>

      <div className="mt-8">
        <CandidateCard name={name.trim()} />
      </div>

      {replacing && guest && (
        <div className="mt-6 flex gap-3 rounded-xl border border-flag/30 bg-flag-soft p-4 text-sm text-ink-2">
          <Icon name="alert" className="mt-0.5 size-5 shrink-0 text-flag" />
          <p>
            This replaces <span className="font-mono font-medium">{guest.id}</span> and erases its exam history from
            this browser.{" "}
            <button type="button" className="font-medium text-ink underline underline-offset-2" onClick={() => setReplacing(false)}>
              Keep my current session
            </button>
          </p>
        </div>
      )}

      <form
        action={async (formData) => {
          if (guest) eraseGuest(guest.id);
          await startGuestSession(formData);
        }}
        className="mt-6 space-y-4"
      >
        <input type="hidden" name="next" value={next} />
        <label className="block">
          <span className="text-sm font-medium">
            Your name <span className="font-normal text-muted">(optional)</span>
          </span>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoComplete="given-name"
            placeholder="e.g. Adaeze"
            className="mt-2 block h-12 w-full rounded-full border border-line bg-surface-2/60 px-5 text-[15px] outline-none transition placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface"
          />
          <span className="mt-2 block text-xs text-muted">Shown on your exam screen and results. Only you see it.</span>
        </label>
        <SubmitButton label="Create my guest session" />
      </form>

      <p className="mt-6 text-xs leading-relaxed text-muted">
        We store one cookie, <code className="font-mono text-ink-2">rb_guest</code>, holding your candidate number and
        name. It lasts a year and renews each visit. Your exam history is saved in this browser only.
      </p>
    </div>
  );
}
