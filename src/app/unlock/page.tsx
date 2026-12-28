import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { Glyph, type GlyphName } from "@/components/Glyph";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SignOutButton } from "@/components/SignOutButton";
import { getAccount } from "@/lib/account";
import { bachsConfigured, bachsMode } from "@/lib/bachs";
import { scorableQuestions, subjects } from "@/lib/bank";
import { site } from "@/lib/site";
import { latestCheckoutId } from "@/lib/unlock";
import { checkPayment, startCheckout } from "./actions";

export const metadata: Metadata = { title: "Unlock the CBT" };

const MESSAGES: Record<string, { tone: "info" | "bad"; text: string }> = {
  cancelled: { tone: "info", text: "Payment cancelled. Nothing was charged. You can try again whenever you're ready." },
  failed: { tone: "bad", text: "The payment didn't go through. Try again, or pick another method on the checkout page." },
  pending: { tone: "info", text: "Your payment is still processing. Give it a minute, then check again." },
  open: { tone: "info", text: "We haven't received the payment yet. If you've just paid, wait a moment and check again." },
  expired: { tone: "info", text: "That checkout expired before it was paid. Start a new one below." },
  mismatch: { tone: "bad", text: "We couldn't match that payment to your account. Sign in with the account you paid from, or contact support with your payment reference." },
  error: { tone: "bad", text: "We couldn't reach the payment service. Please try again in a moment." },
  unconfigured: { tone: "bad", text: "Payments aren't set up on this server yet (missing Bachs keys)." },
};

const perks: { icon: GlyphName; text: string }[] = [
  { icon: "books", text: `All ${scorableQuestions.length.toLocaleString("en-US")} past questions across ${subjects.length} subjects` },
  { icon: "checklist", text: "Fluid tests: your own marking, explanation, timer and subject rules" },
  { icon: "sparkle", text: "Smart coach suggestions from your own results" },
  { icon: "exam", text: "Explanations, textbook references and source papers for every answer" },
  { icon: "chart", text: "Scores, topic mastery and progress tracking" },
];

async function UnlockPanel({ searchParams }: { searchParams: PageProps<"/unlock">["searchParams"] }) {
  const [account, params] = await Promise.all([getAccount(), searchParams]);
  if (!account) redirect("/sign-in?next=/unlock");
  if (account.paid) redirect("/dashboard");
  const pending = !!(await latestCheckoutId(account.userId).catch(() => null));
  const ready = bachsConfigured();
  const status = !ready ? MESSAGES.unconfigured : typeof params.status === "string" ? MESSAGES[params.status] : undefined;
  const firstName = account.name.split(" ")[0] || "there";

  return (
    <div className="rounded-2xl bg-surface-2 p-2">
      <div className="rounded-xl bg-charcoal p-7 text-white">
        <p className="text-sm text-white/70">One payment · no subscription</p>
        <p className="mt-2 text-6xl font-medium tracking-[-0.04em]">{site.price.label}</p>
        <p className="mt-2 text-sm text-white/70">Unlocks the full CBT on your account, on any device.</p>
      </div>

      <div className="p-5 sm:p-6">
        <p className="text-sm text-ink-2">
          Hi {firstName}, your candidate number is <span className="font-mono">{account.candidateNumber}</span>.
        </p>
        <p className="mt-1 truncate text-xs text-muted">Signed in as {account.email}</p>

        {status && (
          <p
            role="status"
            className={`mt-4 flex gap-2 rounded-xl px-4 py-3 text-sm ${status.tone === "bad" ? "bg-bad-soft text-bad" : "bg-lime-soft text-ink-2"}`}
          >
            <Icon name={status.tone === "bad" ? "alert" : "clock"} className="mt-0.5 size-4 shrink-0" />
            {status.text}
          </p>
        )}

        <form action={startCheckout} className="mt-5">
          <button type="submit" className="btn-primary w-full py-3.5 text-[15px]" disabled={!ready}>
            <Icon name="shield" className="size-4" /> Pay {site.price.label} with Bachs
          </button>
        </form>
        {pending && (
          <form action={checkPayment} className="mt-2">
            <button type="submit" className="btn-ghost w-full">
              I&apos;ve paid, check my payment
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-xs leading-relaxed text-muted">
          Secure checkout hosted by Bachs: card or bank transfer. Card details never touch {site.name}.
          {ready && bachsMode() === "sandbox" && <span className="mt-1 block font-medium text-flag">Sandbox mode: no real money is taken.</span>}
        </p>
        <SignOutButton className="mx-auto mt-3 flex items-center gap-1.5 text-xs text-muted hover:text-ink" />
      </div>
    </div>
  );
}

export default function UnlockPage({ searchParams }: PageProps<"/unlock">) {
  return (
    <div className="min-h-dvh p-2.5 sm:p-4">
      <div className="sky relative isolate overflow-hidden rounded-[1.75rem] px-5 pt-5 pb-12 sm:rounded-[2.25rem] sm:px-8">
        <header className="mx-auto flex max-w-[1080px] items-center gap-4 rounded-2xl bg-white/70 py-2 pr-2 pl-3 backdrop-blur-md dark:bg-white/5">
          <Logo />
          <ThemeToggle className="ml-auto" />
        </header>

        <div className="mx-auto mt-12 grid max-w-[1080px] items-start gap-10 lg:grid-cols-[1fr_420px]">
          <div>
            <p className="inline-block rounded-lg bg-white/80 px-3 py-1.5 text-sm text-ink-2 shadow-sm dark:bg-white/10">Almost there</p>
            <h1 className="mt-5 text-4xl leading-[1.05] tracking-[-0.03em] sm:text-6xl">
              Unlock the{" "}
              <span className="tile size-11 align-middle sm:size-14" style={{ transform: "rotate(-6deg)" }}>
                <Glyph name="xray" className="size-[58%]" />
              </span>{" "}
              Full CBT
            </h1>
            <p className="mt-5 max-w-xl text-[17px] text-ink-2">
              One payment of {site.price.label} opens every paper, subject and mode. Practise as often as you like until exam day.
            </p>
            <ul className="mt-8 space-y-3">
              {perks.map((p) => (
                <li key={p.text} className="flex items-center gap-3 text-[15px]">
                  <span className="tile size-9 shrink-0 shadow-none">
                    <Glyph name={p.icon} className="size-5" />
                  </span>
                  {p.text}
                </li>
              ))}
            </ul>
            <Link href="/" className="mt-8 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
              <Icon name="chevronLeft" className="size-4" /> Back to the home page
            </Link>
          </div>

          <Suspense fallback={<div className="h-[420px] animate-pulse rounded-2xl bg-line/50" />}>
            <UnlockPanel searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
