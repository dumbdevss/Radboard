"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Explanation } from "@/components/Explanation";
import { SessionExpired, useGuest } from "@/components/GuestProvider";
import { Glyph } from "@/components/Glyph";
import { Icon } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogoMark } from "@/components/Logo";
import { getQuestion, getTopic, isCorrect, type Question } from "@/lib/bank";
import { useNow } from "@/lib/clock";
import { formatClock, rulesOf, type ExamSession, type ExplainWhen } from "@/lib/exam";
import type { Guest } from "@/lib/guest";
import { submitActive, updateActive, useGuestData } from "@/lib/store";

export function ExamLoading() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="flex items-center gap-3 text-muted">
        <LogoMark className="size-8 animate-pulse" />
        Loading your paper…
      </div>
    </div>
  );
}

export function ExamRunner() {
  const guest = useGuest();
  if (!guest) return <SessionExpired />;
  return <RunnerFor guest={guest} />;
}

function RunnerFor({ guest }: { guest: Guest }) {
  const data = useGuestData(guest.id);
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  const submit = useCallback(
    (timedOut: boolean) => {
      setLeaving(true);
      const id = submitActive(guest.id, timedOut);
      router.replace(id ? `/results/${id}` : "/dashboard");
    },
    [guest.id, router],
  );

  if (!data || leaving) return <ExamLoading />;
  if (!data.active) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <span className="tile mx-auto size-14 shadow-none">
            <Glyph name="exam" className="size-7" />
          </span>
          <h1 className="mt-5 text-4xl">No paper in progress</h1>
          <p className="mt-2 text-muted">Set up a new paper to start the exam screen.</p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/dashboard" className="btn-ghost">Dashboard</Link>
            <Link href="/setup" className="btn-primary">New paper</Link>
          </div>
        </div>
      </div>
    );
  }
  return <Runner guest={guest} session={data.active} onSubmit={submit} />;
}

function Runner({ guest, session, onSubmit }: { guest: Guest; session: ExamSession; onSubmit: (timedOut: boolean) => void }) {
  const router = useRouter();
  const now = useNow();
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const submittedRef = useRef(false);

  const total = session.questionIds.length;
  const index = Math.min(session.current, total - 1);
  const qid = session.questionIds[index];
  const q = getQuestion(qid);
  const pick = session.answers[qid];
  const flagged = session.flags.includes(qid);
  const rules = rulesOf(session.config);
  // Marked as you answer: each answer locks and shows right or wrong straight away.
  const practice = rules.scoring === "instant";
  const locked = practice && pick !== undefined;
  const [openExplain, setOpenExplain] = useState<number | null>(null);
  const answeredCount = session.questionIds.filter((id) => session.answers[id] !== undefined).length;
  const correctCount = practice
    ? session.questionIds.filter((id) => {
        const question = getQuestion(id);
        return question && isCorrect(question, session.answers[id]);
      }).length
    : 0;
  const flaggedCount = session.flags.length;

  const remaining = session.endsAt && now ? session.endsAt - now : null;
  const elapsed = now ? now - session.startedAt : 0;
  const totalTime = session.endsAt ? session.endsAt - session.startedAt : 0;
  const timerState =
    remaining === null ? "none" : remaining <= 60_000 ? "critical" : remaining <= Math.min(300_000, totalTime * 0.15) ? "warn" : "ok";

  const update = useCallback((fn: (s: ExamSession) => ExamSession) => updateActive(guest.id, fn), [guest.id]);

  const go = useCallback(
    (i: number) => {
      update((s) => ({ ...s, current: Math.max(0, Math.min(s.questionIds.length - 1, i)) }));
      setNavOpen(false);
    },
    [update],
  );

  const choose = useCallback(
    (letter: string) => {
      if (locked) return;
      update((s) => ({ ...s, answers: { ...s.answers, [qid]: letter } }));
    },
    [locked, qid, update],
  );

  const clear = () =>
    update((s) => {
      const answers = { ...s.answers };
      delete answers[qid];
      return { ...s, answers };
    });

  const toggleFlag = useCallback(
    () =>
      update((s) => ({
        ...s,
        flags: s.flags.includes(qid) ? s.flags.filter((f) => f !== qid) : [...s.flags, qid],
      })),
    [qid, update],
  );

  // Time up: submit automatically, once.
  useEffect(() => {
    if (remaining !== null && remaining <= 0 && !submittedRef.current) {
      submittedRef.current = true;
      onSubmit(true);
    }
  }, [remaining, onSubmit]);

  // Keyboard shortcuts: letters pick, arrows or N/P move, F flags.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || confirmSubmit) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      const key = e.key.toUpperCase();
      if (q && key.length === 1 && key in q.options) {
        e.preventDefault();
        choose(key);
      } else if (e.key === "ArrowRight" || key === "N") {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === "ArrowLeft" || key === "P") {
        e.preventDefault();
        go(index - 1);
      } else if (key === "F" && !practice) {
        e.preventDefault();
        toggleFlag();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, index, choose, go, toggleFlag, confirmSubmit, practice]);

  if (!q) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <h1 className="text-3xl">This question is no longer in the bank</h1>
          <button type="button" className="btn-primary mt-6" onClick={() => go(index + 1)}>
            Skip it
          </button>
        </div>
      </div>
    );
  }

  const topic = getTopic(q.topic);
  const isLast = index === total - 1;
  const unanswered = total - answeredCount;

  const navigator = (
    <div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-surface px-2 py-2.5">
          <p className="font-mono text-lg font-medium tabular-nums">{answeredCount}</p>
          <p className="text-[11px] text-muted">Answered</p>
        </div>
        <div className="rounded-xl bg-surface px-2 py-2.5">
          <p className="font-mono text-lg font-medium tabular-nums">{unanswered}</p>
          <p className="text-[11px] text-muted">Left</p>
        </div>
        <div className="rounded-xl bg-surface px-2 py-2.5">
          <p className="font-mono text-lg font-medium tabular-nums text-flag">{flaggedCount}</p>
          <p className="text-[11px] text-muted">Flagged</p>
        </div>
      </div>
      <div className="mt-4 grid max-h-[46vh] grid-cols-6 gap-1.5 overflow-y-auto p-0.5 lg:max-h-[calc(100dvh-26rem)]">
        {session.questionIds.map((id, i) => {
          const a = session.answers[id];
          const f = session.flags.includes(id);
          const cur = i === index;
          const question = getQuestion(id);
          let tone = "border border-line bg-surface text-ink-2 hover:border-line-strong";
          if (a !== undefined) {
            if (practice && question) tone = isCorrect(question, a) ? "bg-ok text-white" : "bg-bad text-white";
            else tone = "bg-brand text-brand-ink";
          }
          return (
            <button
              key={id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Question ${i + 1}${a !== undefined ? ", answered" : ""}${f ? ", flagged" : ""}`}
              aria-current={cur ? "step" : undefined}
              className={`relative grid aspect-square place-items-center rounded-full font-mono text-xs font-medium tabular-nums transition ${tone} ${
                cur ? "ring-2 ring-ink ring-offset-2 ring-offset-surface-2" : ""
              }`}
            >
              {i + 1}
              {f && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-surface-2 bg-flag" />}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-sm ${practice ? "bg-ok" : "bg-brand"}`} /> {practice ? "Correct" : "Answered"}
        </span>
        {practice && (
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-bad" /> Wrong
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm border border-line-strong" /> Not answered
        </span>
        {!practice && (
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-flag" /> Flagged
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      {/* Exam bar */}
      <header className="sticky top-0 z-30 bg-canvas/90 px-2.5 pt-2.5 backdrop-blur-md sm:px-4 sm:pt-4">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl bg-surface-2">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-5 sm:px-6">
          <LogoMark className="size-8 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{session.title}</p>
            <p className="truncate text-xs text-muted">
              {guest.name} · <span className="font-mono">{guest.id}</span>
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <span className="hidden sm:block">
              <ThemeToggle />
            </span>
            {practice && answeredCount > 0 && (
              <div
                className="hidden items-center gap-2 rounded-full bg-charcoal px-4 py-2 text-sm font-medium text-white tabular-nums md:flex"
                aria-label={`${correctCount} of ${answeredCount} correct so far`}
              >
                <Icon name="check" className="size-4 text-lime" strokeWidth={2.5} />
                {correctCount}/{answeredCount}
                <span className="text-white/60">{Math.round((100 * correctCount) / answeredCount)}%</span>
              </div>
            )}
            {remaining !== null ? (
              <div
                role="timer"
                aria-label="Time remaining"
                className={`flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-sm font-medium tabular-nums sm:text-base ${
                  timerState === "critical"
                    ? "timer-critical border-bad/40 bg-bad-soft text-bad"
                    : timerState === "warn"
                      ? "border-flag/40 bg-flag-soft text-flag"
                      : "border-line bg-surface text-ink"
                }`}
              >
                <Icon name="clock" className="size-4" strokeWidth={2} />
                {formatClock(remaining)}
              </div>
            ) : (
              <div className="hidden items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 font-mono text-sm text-muted tabular-nums sm:flex">
                <Icon name="clock" className="size-4" />
                {formatClock(elapsed)}
              </div>
            )}
            <button type="button" className="btn-ghost px-3 lg:hidden" onClick={() => setNavOpen(true)} aria-label="Open question navigator">
              <Icon name="grid" className="size-4" />
              <span className="font-mono text-xs tabular-nums">
                {index + 1}/{total}
              </span>
            </button>
            <button type="button" className="btn-primary" onClick={() => setConfirmSubmit(true)}>
              {practice ? "Finish" : "Submit"}
            </button>
          </div>
        </div>
        <div className="h-1 bg-line-strong/50">
          <div className="h-full bg-ink transition-[width] duration-300" style={{ width: `${(100 * answeredCount) / total}%` }} />
        </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 items-start gap-4 px-2.5 py-4 sm:px-4 lg:grid-cols-[1fr_320px]">
        {/* Question */}
        <main className="overflow-hidden rounded-2xl bg-surface-2">
          <div className="flex flex-wrap items-center gap-3 px-5 pt-5 sm:px-8 sm:pt-6">
            <p className="rounded-full bg-charcoal px-3.5 py-1.5 text-sm font-medium text-white tabular-nums">
              Question {index + 1} <span className="text-white/60">of {total}</span>
            </p>
            {topic && <span className="rounded-full bg-lime px-3 py-1 text-sm font-medium text-lime-ink">{topic.short}</span>}
            {!practice && (
              <button
                type="button"
                onClick={toggleFlag}
                aria-pressed={flagged}
                className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                  flagged ? "border-flag/40 bg-flag-soft text-flag" : "border-line bg-surface text-ink-2 hover:text-ink"
                }`}
              >
                <Icon name="flag" className="size-4" />
                {flagged ? "Flagged" : "Flag for review"}
              </button>
            )}
          </div>

          <div key={qid} className="rise px-5 py-7 sm:px-8 sm:py-8">
            <h1 className="text-xl leading-snug tracking-tight text-pretty sm:text-[26px]">{q.question}</h1>

            <div role="radiogroup" aria-label="Options" className="mt-7 grid gap-3">
              {Object.entries(q.options).map(([letter, text]) => {
                const chosen = pick === letter;
                const right = q.answer.includes(letter);
                let tone = chosen
                  ? "border-ink bg-surface ring-1 ring-ink"
                  : "border-transparent bg-surface hover:border-line-strong";
                let badge = chosen ? "bg-lime text-lime-ink" : "bg-surface-2 text-ink-2 group-hover:bg-lime-soft";
                if (locked) {
                  if (right) {
                    tone = "border-ok bg-ok-soft ring-1 ring-ok";
                    badge = "bg-ok text-white";
                  } else if (chosen) {
                    tone = "border-bad bg-bad-soft ring-1 ring-bad";
                    badge = "bg-bad text-white";
                  } else {
                    tone = "border-line bg-surface opacity-60";
                    badge = "bg-surface-2 text-muted";
                  }
                }
                return (
                  <button
                    key={letter}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    disabled={locked}
                    onClick={() => choose(letter)}
                    className={`group flex w-full items-center gap-4 rounded-2xl border px-4 py-3.5 text-left text-[15px] transition sm:text-base ${tone} disabled:cursor-default`}
                  >
                    <span className={`grid size-9 shrink-0 place-items-center rounded-full font-mono text-sm font-medium transition ${badge}`}>
                      {letter}
                    </span>
                    <span className="flex-1 leading-snug">{text}</span>
                    {locked && right && <Icon name="check" className="size-5 text-ok" strokeWidth={2.5} />}
                    {locked && chosen && !right && <Icon name="x" className="size-5 text-bad" strokeWidth={2.5} />}
                  </button>
                );
              })}
            </div>

            {locked && (
              <Feedback
                key={qid}
                q={q}
                pick={pick}
                explain={rules.explain}
                open={openExplain === qid}
                onOpen={() => setOpenExplain(qid)}
              />
            )}
          </div>

          <div className="flex items-center gap-3 border-t border-line-strong/50 px-5 py-4 sm:px-8">
            <button type="button" className="btn-ghost" onClick={() => go(index - 1)} disabled={index === 0}>
              <Icon name="chevronLeft" className="size-4" /> <span className="hidden sm:inline">Previous</span>
            </button>
            {!practice && pick !== undefined && (
              <button type="button" className="text-sm font-medium text-muted hover:text-ink" onClick={clear}>
                Clear answer
              </button>
            )}
            <div className="ml-auto">
              {isLast ? (
                <button type="button" className="btn-primary" onClick={() => setConfirmSubmit(true)}>
                  {practice ? "Finish" : "Review & submit"}
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={() => go(index + 1)}>
                  {practice && !locked ? "Skip" : "Next"}
                  <Icon name="chevronRight" className="size-4" />
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Navigator: sidebar on large screens */}
        <aside className="sticky top-28 hidden rounded-2xl bg-surface-2 p-5 lg:block">
          <p className="mb-4 text-lg font-medium tracking-tight">Question navigator</p>
          {navigator}
          <div className="mt-5 border-t border-line-strong/50 pt-4 text-xs text-muted">
            <p className="flex items-center gap-1.5 font-medium text-ink-2">
              <Icon name="keyboard" className="size-4" /> Shortcuts
            </p>
            <p className="mt-1.5 leading-relaxed">
              <kbd className="font-mono">A</kbd>–<kbd className="font-mono">D</kbd> answer · <kbd className="font-mono">←</kbd>{" "}
              <kbd className="font-mono">→</kbd> move{!practice && <> · <kbd className="font-mono">F</kbd> flag</>}
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost mt-4 w-full"
            onClick={() => router.push("/dashboard")}
          >
            <Icon name="home" className="size-4" /> Save and exit
          </button>
        </aside>
      </div>

      {/* Navigator: bottom sheet on small screens */}
      {navOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Question navigator">
          <button type="button" className="absolute inset-0 bg-[#1d1c1f]/45 backdrop-blur-[2px]" onClick={() => setNavOpen(false)} aria-label="Close" />
          <div className="rise absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-line bg-surface p-5 pb-8">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-lg font-medium tracking-tight">Question navigator</p>
              <button type="button" className="rounded-full p-1.5 text-muted hover:bg-surface-2" onClick={() => setNavOpen(false)} aria-label="Close navigator">
                <Icon name="x" className="size-5" />
              </button>
            </div>
            {navigator}
            <button type="button" className="btn-ghost mt-5 w-full" onClick={() => router.push("/dashboard")}>
              <Icon name="home" className="size-4" /> Save and exit
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        title={practice ? "Finish this study session?" : "Submit your paper?"}
        confirmLabel={practice ? "Finish and see results" : "Submit paper"}
        onConfirm={() => {
          submittedRef.current = true;
          setConfirmSubmit(false);
          onSubmit(false);
        }}
      >
        <span className="block">
          You&apos;ve answered <strong className="text-ink">{answeredCount}</strong> of {total} questions.
        </span>
        {unanswered > 0 && (
          <span className="mt-1 block">
            {unanswered} unanswered question{unanswered === 1 ? "" : "s"} will be marked wrong.
          </span>
        )}
        {!practice && flaggedCount > 0 && (
          <span className="mt-1 block text-flag">
            {flaggedCount} question{flaggedCount === 1 ? " is" : "s are"} still flagged for review.
          </span>
        )}
        {remaining !== null && remaining > 0 && <span className="mt-1 block">You still have {formatClock(remaining)} left.</span>}
      </ConfirmDialog>
    </div>
  );
}

/** What shows under a marked answer, following the paper's explanation rule. */
function Feedback({
  q,
  pick,
  explain,
  open,
  onOpen,
}: {
  q: Question;
  pick: string;
  explain: ExplainWhen;
  open: boolean;
  onOpen: () => void;
}) {
  const right = isCorrect(q, pick);
  const show = explain === "always" || (explain === "missed" && !right) || open;
  if (show) {
    return (
      <div className="rise mt-7 rounded-2xl bg-surface p-5">
        <Explanation q={q} pick={pick} />
      </div>
    );
  }
  return (
    <div className="rise mt-7 flex flex-wrap items-center gap-3 rounded-2xl bg-surface p-4 text-[15px]">
      {right ? (
        <span className="inline-flex items-center gap-1.5 font-medium text-ok">
          <Icon name="check" className="size-4" strokeWidth={2.5} /> Correct
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 font-medium text-bad">
          <Icon name="x" className="size-4" strokeWidth={2.5} /> Incorrect
        </span>
      )}
      <span className="text-sm text-muted">
        {explain === "end" ? "Explanations are waiting in your results." : "Explanations show only for misses in this paper."}
      </span>
      {explain === "missed" && (
        <button type="button" className="ml-auto text-sm font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline" onClick={onOpen}>
          Show explanation
        </button>
      )}
    </div>
  );
}
