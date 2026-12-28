"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signIn, signUp, type AuthFormState } from "@/app/actions";
import { Icon } from "@/components/Icon";

const inputClass =
  "mt-2 block h-12 w-full rounded-full border border-line bg-surface-2/60 px-5 text-[15px] outline-none transition placeholder:text-muted/70 focus:border-ink/40 focus:bg-surface";

export function AuthForm({ mode, next, notice }: { mode: "sign-in" | "sign-up"; next: string; notice?: string }) {
  const signingUp = mode === "sign-up";
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signingUp ? signUp : signIn, {});
  const [showPassword, setShowPassword] = useState(false);
  const other = signingUp ? "/sign-in" : "/sign-up";
  const otherHref = next === "/dashboard" ? other : `${other}?next=${encodeURIComponent(next)}`;
  const message = state.error ?? state.notice ?? notice;

  return (
    <div className="rise">
      <p className="inline-block rounded-lg bg-surface-2 px-3 py-1.5 text-sm text-ink-2">{signingUp ? "New candidate" : "Welcome back"}</p>
      <h1 className="mt-4 text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">{signingUp ? "Create Your Account" : "Sign In to RadBoard"}</h1>
      <p className="mt-3 text-muted">
        {signingUp
          ? "You'll get a candidate number for your practice papers. Unlocking the CBT is saved to this account."
          : "Pick up where you left off: your candidate number and paid access come with you."}
      </p>

      {message && (
        <p
          role={state.error ? "alert" : "status"}
          className={`mt-6 flex gap-2 rounded-xl px-4 py-3 text-sm ${state.error ? "bg-bad-soft text-bad" : "bg-lime-soft text-ink-2"}`}
        >
          <Icon name={state.error ? "alert" : "check"} className="mt-0.5 size-4 shrink-0" />
          {message}
        </p>
      )}

      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />
        {signingUp && (
          <label className="block">
            <span className="text-sm font-medium">Your name</span>
            <input
              name="name"
              defaultValue={state.name}
              key={`name-${state.name ?? ""}`}
              required
              maxLength={40}
              autoComplete="name"
              placeholder="e.g. Adaeze Okafor"
              className={inputClass}
            />
            <span className="mt-2 block text-xs text-muted">Shown on your exam screen and results.</span>
          </label>
        )}
        <label className="block">
          <span className="text-sm font-medium">Email</span>
          <input
            name="email"
            type="email"
            defaultValue={state.email}
            key={`email-${state.email ?? ""}`}
            required
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Password</span>
          <span className="relative mt-2 block">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={signingUp ? 8 : undefined}
              maxLength={128}
              autoComplete={signingUp ? "new-password" : "current-password"}
              placeholder={signingUp ? "At least 8 characters" : "Your password"}
              className={`${inputClass} mt-0 pr-20`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-2 my-auto h-8 rounded-full px-3 text-xs font-medium text-muted hover:text-ink"
              aria-pressed={showPassword}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>
        <button type="submit" className="btn-primary w-full py-3.5 text-[15px]" disabled={pending}>
          {pending ? (signingUp ? "Creating your account…" : "Signing in…") : signingUp ? "Create account" : "Sign in"}
          {!pending && <Icon name="arrowRight" className="size-4" strokeWidth={2.25} />}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {signingUp ? "Already have an account?" : "New to RadBoard?"}{" "}
        <Link href={otherHref} className="font-medium text-ink underline underline-offset-4">
          {signingUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
