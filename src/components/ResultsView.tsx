"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatWhen } from "@/components/Dashboard";
import { Explanation } from "@/components/Explanation";
import { SessionExpired, useGuest } from "@/components/GuestProvider";
import { Icon } from "@/components/Icon";
import { ScoreRing } from "@/components/ScoreRing";
import { baseConfig, useLaunchExam } from "@/components/useLaunchExam";
import { getQuestion, getTopic, isCorrect, type Question } from "@/lib/bank";
import { analyseHistory, formatDuration, rulesOf, topicBreakdown, type Attempt } from "@/lib/exam";
import { site } from "@/lib/site";
import { useGuestData } from "@/lib/store";

type Filter = "all" | "wrong" | "unanswered" | "flagged" | "correct";

export function ResultsSkeleton() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse px-5 py-12 sm:px-8">
      <div className="h-10 w-72 rounded-lg bg-line/70" />
      <div className="mt-8 h-72 rounded-2xl bg-line/50" />
      <div className="mt-6 h-96 rounded-2xl bg-line/40" />
    </div>
  );
}

export function ResultsView({ id }: { id: string }) {
  const guest = useGuest();
  if (!guest) return <SessionExpired />;
  return <ResultsFor guestId={guest.id} attemptId={id} />;
}

function ResultsFor({ guestId, attemptId }: { guestId: string; attemptId: string }) {
  const data = useGuestData(guestId);
  const attempts = data?.attempts;
  const history = useMemo(() => analyseHistory(attempts ?? []), [attempts]);
  const { launch, dialog } = useLaunchExam(guestId, history, !!data?.active);
  const [filter, setFilter] = useState<Filter>("all");

  if (!data) return <ResultsSkeleton />;
  const attempt = data.attempts.find((a) => a.id === attemptId);
  if (!attempt) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <h1 className="text-4xl">Result not found</h1>
        <p className="mt-3 text-muted">This result isn&apos;t saved in this browser. Results stay in the browser where the paper was sat.</p>
        <Link href="/dashboard" className="btn-primary mt-8">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <>
      {dialog}
      <Results attempt={attempt} filter={filter} setFilter={setFilter} onRetake={(ids) =>
        launch({
          ...baseConfig,
          mode: attempt.mode,
          scoring: rulesOf(attempt.config).scoring,
          explain: rulesOf(attempt.config).explain,
          secondsPerQuestion: attempt.config.secondsPerQuestion,
          questionIds: ids,
          count: ids.length,
          title: "Retake · missed questions",
        })
      } />
    </>
  );
}

function Results({
  attempt,
  filter,
  setFilter,
  onRetake,
}: {
  attempt: Attempt;
  filter: Filter;
  setFilter: (f: Filter) => void;
  onRetake: (ids: number[]) => void;
}) {
  type Row = { n: number; q: Question; pick: string | undefined; flagged: boolean };
  const rows: Row[] = [];
  attempt.questionIds.forEach((id, i) => {
    const q = getQuestion(id);
    if (q) rows.push({ n: i + 1, q, pick: attempt.answers[id] as string | undefined, flagged: attempt.flags.includes(id) });
  });

  const status = (r: Row) =>
    r.pick === undefined ? "unanswered" : isCorrect(r.q, r.pick) ? "correct" : "wrong";
  const missedIds = rows.filter((r) => status(r) !== "correct").map((r) => r.q.id);
  const counts: Record<Filter, number> = {
    all: rows.length,
    wrong: rows.filter((r) => status(r) === "wrong").length,
    unanswered: rows.filter((r) => status(r) === "unanswered").length,
    flagged: rows.filter((r) => r.flagged).length,
    correct: rows.filter((r) => status(r) === "correct").length,
  };
  const shown = rows.filter((r) => filter === "all" || (filter === "flagged" ? r.flagged : status(r) === filter));
  const breakdown = topicBreakdown(attempt);
  const timeUsed = Math.min(attempt.submittedAt, attempt.endsAt ?? Infinity) - attempt.startedAt;
  const met = attempt.percent >= site.targetScore;

  const headline =
    attempt.percent >= 80
      ? "Outstanding."
      : attempt.percent >= 70
        ? "Strong paper."
        : met
          ? "Above the target."
          : attempt.percent >= 35
            ? "Getting there."
            : "A tough one.";

  return (
    <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 sm:py-6">
      {/* Score */}
      <section className="rise sky overflow-hidden rounded-[1.75rem]">
        <div className="px-6 pt-6 sm:px-10">
          <Link href="/dashboard" className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-3 py-1.5 text-sm text-ink-2 shadow-sm hover:text-ink dark:bg-white/10">
            <Icon name="chevronLeft" className="size-4" /> Dashboard
          </Link>
        </div>
        <div className="grid gap-8 p-6 sm:p-10 sm:pt-6 md:grid-cols-[auto_1fr] md:items-center">
          <div className="mx-auto md:mx-0">
            <ScoreRing percent={attempt.percent} target={site.targetScore} />
          </div>
          <div>
            <p className="text-sm text-ink-2">
              {attempt.title} · {formatWhen(attempt.submittedAt)}
            </p>
            <h1 className="mt-2 text-4xl leading-tight tracking-[-0.03em] sm:text-[56px]">{headline}</h1>
            <p className="mt-3 text-[17px] text-ink-2">
              You scored {attempt.correct} out of {attempt.total}.{" "}
              {met
                ? `That clears the ${site.targetScore}% practice target.`
                : `The practice target is ${site.targetScore}%: keep going.`}
              {attempt.timedOut && " Time ran out, so the paper was submitted automatically."}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {missedIds.length > 0 && (
                <button type="button" className="btn-primary" onClick={() => onRetake(missedIds)}>
                  <Icon name="rotate" className="size-4" /> Retake {missedIds.length} missed
                </button>
              )}
              <Link href="/setup" className="btn-ghost">
                <Icon name="plus" className="size-4" /> New paper
              </Link>
              <a href="#review" className="btn-ghost">
                <Icon name="eye" className="size-4" /> Review answers
              </a>
            </div>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-2 p-2 pt-0 sm:grid-cols-4">
          {[
            { label: "Correct", value: attempt.correct, tone: "text-ok" },
            { label: "Wrong", value: attempt.wrong, tone: "text-bad" },
            { label: "Unanswered", value: attempt.unanswered, tone: "text-muted" },
            { label: "Time used", value: formatDuration(timeUsed), tone: "text-ink" },
          ].map((s, i) => (
            <div key={s.label} className={`rounded-2xl px-5 py-4 ${i === 0 ? "bg-charcoal text-white" : "bg-surface"}`}>
              <dt className={`text-sm ${i === 0 ? "text-white/75" : "text-muted"}`}>{s.label}</dt>
              <dd className={`mt-0.5 text-4xl font-medium tracking-[-0.03em] tabular-nums ${i === 0 ? "text-lime" : s.tone}`}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Topics */}
      {breakdown.length > 0 && (
        <section className="mt-4 rounded-2xl bg-surface-2 p-6 sm:p-8">
          <h2 className="text-2xl">By Topic</h2>
          <ul className="mt-5 space-y-4">
            {breakdown.map(({ topic, correct, total }) => {
              const pct = Math.round((100 * correct) / total);
              return (
                <li key={topic.id}>
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="font-medium">{topic.name}</span>
                    <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
                      {correct}/{total} · {pct}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line-strong/60">
                    <div
                      className={`h-full rounded-full ${pct >= 70 ? "bg-ok" : pct >= site.targetScore ? "bg-flag" : "bg-bad"}`}
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Review */}
      <section id="review" className="mt-12 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl tracking-[-0.03em] sm:text-[44px]">Review Your Answers</h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", "All"],
                ["wrong", "Wrong"],
                ["unanswered", "Unanswered"],
                ["flagged", "Flagged"],
                ["correct", "Correct"],
              ] as const
            ).map(([f, label]) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                disabled={counts[f] === 0 && f !== "all"}
                className={`rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-40 ${
                  filter === f ? "bg-brand text-brand-ink" : "bg-surface-2 text-ink-2 hover:bg-line"
                }`}
              >
                {label} <span className="font-mono text-xs opacity-70">{counts[f]}</span>
              </button>
            ))}
          </div>
        </div>

        <ol className="mt-6 space-y-4">
          {shown.map(({ n, q, pick, flagged }) => {
            const st = status({ n, q, pick, flagged });
            return (
              <li key={q.id} className="overflow-hidden rounded-2xl bg-surface-2">
                <div className="flex flex-wrap items-center gap-3 px-5 pt-5 sm:px-6">
                  <span
                    className={`grid size-7 place-items-center rounded-full ${
                      st === "correct" ? "bg-ok-soft text-ok" : st === "wrong" ? "bg-bad-soft text-bad" : "bg-surface text-muted"
                    }`}
                  >
                    <Icon name={st === "correct" ? "check" : st === "wrong" ? "x" : "chevronRight"} className="size-4" strokeWidth={2.5} />
                  </span>
                  <span className="text-sm font-medium">Question {n}</span>
                  <span className="rounded-full bg-lime px-2.5 py-0.5 text-xs font-medium text-lime-ink">{getTopic(q.topic)?.short}</span>
                  {flagged && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-flag">
                      <Icon name="flag" className="size-3.5" /> Flagged
                    </span>
                  )}
                </div>
                <div className="p-5 sm:p-6">
                  <p className="text-lg leading-snug font-medium tracking-tight">{q.question}</p>
                  <ul className="mt-4 grid gap-2">
                    {Object.entries(q.options).map(([letter, text]) => {
                      const right = q.answer.includes(letter);
                      const chosen = pick === letter;
                      return (
                        <li
                          key={letter}
                          className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[15px] ${
                            right ? "border-ok/50 bg-ok-soft" : chosen ? "border-bad/50 bg-bad-soft" : "border-transparent bg-surface"
                          }`}
                        >
                          <span
                            className={`grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs font-medium ${
                              right ? "bg-ok text-white" : chosen ? "bg-bad text-white" : "bg-surface-2 text-muted"
                            }`}
                          >
                            {letter}
                          </span>
                          <span className="flex-1">{text}</span>
                          {chosen && (
                            <span className={`text-xs font-medium ${right ? "text-ok" : "text-bad"}`}>Your answer</span>
                          )}
                          {!chosen && right && <span className="text-xs font-medium text-ok">Correct answer</span>}
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-5 rounded-xl bg-surface p-5">
                    <Explanation q={q} pick={pick} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
