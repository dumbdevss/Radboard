"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SessionExpired, useGuest } from "@/components/GuestProvider";
import { Glyph } from "@/components/Glyph";
import { Icon } from "@/components/Icon";
import { useLaunchExam } from "@/components/useLaunchExam";
import { baseConfig, presets, suggestions, type Plan } from "@/lib/plans";
import { countBySubject, scorableQuestions, subjects, topicsOf } from "@/lib/bank";
import { analyseHistory, formatClock, type Attempt } from "@/lib/exam";
import { useNow } from "@/lib/clock";
import { discardActive, useGuestData } from "@/lib/store";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function formatWhen(ms: number) {
  const d = new Date(ms);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (sameDay) return `Today, ${time}`;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
}

function scoreTone(p: number) {
  return p >= 70 ? "bg-ok-soft text-ok" : p >= 50 ? "bg-flag-soft text-flag" : "bg-bad-soft text-bad";
}

export function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-4 sm:px-6 sm:py-6">
      <div className="h-56 rounded-[1.75rem] bg-line/60" />
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-40 rounded-2xl bg-line/50" />
        ))}
      </div>
      <div className="mt-8 h-80 rounded-2xl bg-line/40" />
    </div>
  );
}

export function Dashboard() {
  const guest = useGuest();
  if (!guest) return <SessionExpired />;
  return <DashboardFor guestId={guest.id} name={guest.name} />;
}

function DashboardFor({ guestId, name }: { guestId: string; name: string }) {
  const data = useGuestData(guestId);
  const attempts = data?.attempts;
  const history = useMemo(() => analyseHistory(attempts ?? []), [attempts]);
  const { launch, dialog } = useLaunchExam(guestId, history, !!data?.active);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [masterySubject, setMasterySubject] = useState(subjects[0].id);
  const now = useNow();
  const subjectCounts = useMemo(() => countBySubject(), []);

  if (!data) return <DashboardSkeleton />;

  const active = data.active;
  const recent = [...data.attempts].sort((a, b) => b.submittedAt - a.submittedAt);
  const coverage = Math.round((100 * history.seen.size) / scorableQuestions.length);
  const firstName = name.split(" ")[0];

  // Shared with the setup screen, so a preset means the same rules everywhere.
  const shared = presets(history);
  const quick = ["full-mock", "quick", "study", "mistakes"]
    .map((id) => shared.find((p) => p.id === id))
    .filter((p): p is Plan => !!p)
    .map((p, i) => ({ ...p, accent: i === 0 }));
  const coach = suggestions(history);

  const answeredInActive = active ? Object.keys(active.answers).length : 0;
  const remaining = active?.endsAt ? active.endsAt - now : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      {dialog}

      {/* Welcome banner */}
      <section className="sky rise relative overflow-hidden rounded-[1.75rem] px-6 py-10 sm:px-10 sm:py-12">
        <div className="relative flex flex-wrap items-end justify-between gap-8">
          <div>
            <p className="inline-block rounded-lg bg-white/80 px-3 py-1.5 text-sm text-ink-2 shadow-sm dark:bg-white/10">
              Candidate <span className="font-mono">{guestId}</span>
            </p>
            <h1 className="mt-5 text-4xl leading-[1.08] tracking-[-0.03em] sm:text-5xl">
              {greeting()}, {firstName}{" "}
              <span className="tile size-10 align-middle sm:size-12" style={{ transform: "rotate(-6deg)" }}>
                <Glyph name="sparkle" className="size-[56%]" />
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-[17px] text-ink-2">
              {history.attempts === 0
                ? "Ready to start revising? Begin with a quick test or a full mock."
                : `You've sat ${history.attempts} paper${history.attempts === 1 ? "" : "s"} and seen ${history.seen.size.toLocaleString("en-US")} of ${scorableQuestions.length.toLocaleString("en-US")} questions.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => launch(quick[0].config)} className="btn-primary px-6 py-3">
              <Icon name="play" className="size-4" /> Start full mock
            </button>
            <Link href="/setup" className="btn-ghost px-6 py-3">
              <Icon name="plus" className="size-4" /> Custom paper
            </Link>
          </div>
        </div>
      </section>

      {active && (
        <div className="rise mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-charcoal p-5 text-white">
          <span className="tile size-11 shadow-none">
            <Glyph name="play" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Unfinished: {active.title}</p>
            <p className="text-sm text-white/70">
              {answeredInActive} of {active.questionIds.length} answered
              {remaining !== null &&
                (remaining > 0 ? ` · ${formatClock(remaining)} left on the clock` : " · time is up, submit to see your score")}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => setConfirmDiscard(true)}>
              Discard
            </button>
            <Link href="/exam" className="btn-lime">
              Resume <Icon name="arrowRight" className="size-4" />
            </Link>
          </div>
          <ConfirmDialog
            open={confirmDiscard}
            onClose={() => setConfirmDiscard(false)}
            title="Discard this paper?"
            confirmLabel="Discard"
            tone="danger"
            onConfirm={() => {
              discardActive(guestId);
              setConfirmDiscard(false);
            }}
          >
            Your answers so far will be thrown away and the paper won&apos;t be scored.
          </ConfirmDialog>
        </div>
      )}

      {/* Stats: one dark card, the rest warm grey */}
      <section className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Papers sat", value: String(history.attempts), note: "Mocks and study sessions", dark: true },
          { label: "Average score", value: history.averagePercent === null ? "–" : `${history.averagePercent}%`, note: "Across every paper" },
          { label: "Best score", value: history.bestPercent === null ? "–" : `${history.bestPercent}%`, note: "Your personal best" },
          { label: "Bank covered", value: `${coverage}%`, note: `${history.seen.size.toLocaleString("en-US")} questions seen`, bar: coverage },
        ].map((s) => (
          <div key={s.label} className={`flex min-h-40 flex-col rounded-2xl p-5 ${s.dark ? "bg-charcoal text-white" : "bg-surface-2"}`}>
            <p className={`text-sm ${s.dark ? "text-white/80" : "text-ink-2"}`}>{s.label}</p>
            <p className="mt-1 text-5xl font-medium tracking-[-0.04em] tabular-nums">{s.value}</p>
            <div className="mt-auto pt-4">
              {s.bar !== undefined && (
                <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-line-strong/70">
                  <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(2, s.bar)}%` }} />
                </div>
              )}
              <p className={`text-sm ${s.dark ? "text-white/65" : "text-muted"}`}>{s.note}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Subjects */}
      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl">My Subjects</h2>
          <Link href="/setup" className="btn-ghost">
            Build a paper
          </Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {subjects.map((s) => {
            const st = history.subjectStats[s.id];
            const pct = st && st.answered ? Math.round((100 * st.correct) / st.answered) : null;
            const total = subjectCounts[s.id] ?? 0;
            return (
              <div key={s.id} className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl p-4 text-white">
                <Image src={s.image} alt="" fill sizes="(min-width: 1280px) 260px, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c1f]/95 via-[#1d1c1f]/35 to-transparent" />
                <span className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-[#2e2b30]">
                  <span className={`size-2 rounded-full ${pct === null ? "bg-line-strong" : pct >= 70 ? "bg-ok" : pct >= 50 ? "bg-flag" : "bg-bad"}`} />
                  {pct === null ? "Not started" : `${pct}% correct`}
                </span>
                <div className="relative">
                  <span className="rounded-full bg-lime px-2.5 py-0.5 text-xs font-medium text-lime-ink">{total} questions</span>
                  <p className="mt-2 text-lg leading-tight font-medium">{s.short}</p>
                  <button
                    type="button"
                    disabled={total === 0}
                    onClick={() =>
                      launch({ ...baseConfig, subjects: [s.id], count: Math.min(50, total), secondsPerQuestion: 60, title: `Mock exam · ${s.short}` })
                    }
                    className="mt-3 w-full rounded-full bg-white py-2 text-sm font-medium text-[#2e2b30] transition hover:bg-lime disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {total === 0 ? "Coming soon" : "Start mock"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Smart coach */}
      {coach.length > 0 && (
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl sm:text-3xl">Suggested for You</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-3 py-1 text-xs font-medium text-white">
                <Glyph name="sparkle" className="size-3.5 text-lime" /> Smart coach
              </span>
            </div>
            <Link href="/setup" className="btn-ghost">
              Write your own rules
            </Link>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {coach.map((p) => (
              <div key={p.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-start gap-3">
                  <span className="tile size-11 shrink-0 shadow-none">
                    <Glyph name={p.icon} className="size-6" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-lg leading-tight font-medium tracking-tight">{p.title}</p>
                    <p className="mt-1 text-sm text-muted">{p.detail}</p>
                  </div>
                </div>
                <p className="mt-4 flex gap-2 rounded-xl bg-lime-soft px-3 py-2.5 text-sm text-ink-2">
                  <Glyph name="sparkle" className="mt-0.5 size-4 shrink-0" />
                  {p.why}
                </p>
                <div className="mt-auto flex gap-2 pt-4">
                  <button type="button" className="btn-primary flex-1" onClick={() => launch(p.config)}>
                    Start
                  </button>
                  <Link href={`/setup?plan=${p.id}`} className="btn-ghost flex-1">
                    Customise
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quick start */}
      <section className="mt-10">
        <h2 className="text-2xl sm:text-3xl">Quick Start</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quick.map((p) => (
            <button
              key={p.title}
              type="button"
              disabled={p.disabled}
              onClick={() => launch(p.config)}
              className={`group flex min-h-40 flex-col rounded-2xl p-5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                p.accent ? "bg-charcoal text-white" : "border border-line bg-surface-2 hover:border-charcoal hover:bg-charcoal hover:text-white"
              }`}
            >
              <span className={`grid size-11 place-items-center rounded-xl ${p.accent ? "bg-white text-[#2e2b30]" : "bg-lime text-lime-ink"}`}>
                {p.accent ? <Icon name="arrowUpRight" className="size-5" /> : <Glyph name={p.icon} className="size-6" />}
              </span>
              <span className="mt-auto block pt-6 text-lg font-medium tracking-tight">{p.title}</span>
              <span className={`block text-sm ${p.accent ? "text-white/70" : "text-muted group-hover:text-white/70"}`}>{p.detail}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-10 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        {/* Topic mastery */}
        <section className="rounded-2xl bg-surface-2 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl">Topic Mastery</h2>
            <select
              value={masterySubject}
              onChange={(e) => setMasterySubject(e.target.value)}
              aria-label="Subject"
              className="rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-medium"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.short}
                </option>
              ))}
            </select>
          </div>
          <ul className="mt-5 space-y-4">
            {topicsOf(masterySubject).map((t) => {
              const s = history.topicStats[t.id];
              const pct = s && s.answered ? Math.round((100 * s.correct) / s.answered) : null;
              return (
                <li key={t.id} className="group">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium" title={t.name}>
                      {t.short}
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="font-mono text-xs text-muted tabular-nums">
                        {pct === null ? "Not started" : `${pct}% · ${s.answered} answered`}
                      </span>
                      <Link
                        href={`/setup?topic=${t.id}`}
                        className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-ink-2 transition group-hover:bg-lime group-hover:text-lime-ink"
                      >
                        Practise
                      </Link>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line-strong/60">
                    {pct !== null && (
                      <div
                        className={`h-full rounded-full ${pct >= 70 ? "bg-ok" : pct >= 50 ? "bg-flag" : "bg-bad"}`}
                        style={{ width: `${Math.max(3, pct)}%` }}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Recent results */}
        <section className="flex flex-col rounded-2xl bg-surface-2 p-6">
          <h2 className="text-xl">Recent Results</h2>
          {recent.length === 0 ? (
            <div className="my-auto py-12 text-center">
              <span className="tile mx-auto size-12 shadow-none">
                <Glyph name="checklist" className="size-6" />
              </span>
              <p className="mt-4 font-medium">No papers yet</p>
              <p className="mt-1 text-sm text-muted">Your scores will appear here after you submit a paper.</p>
              <button type="button" className="btn-primary mt-6" onClick={() => launch(quick[1].config)}>
                Take a quick test
              </button>
            </div>
          ) : (
            <>
              <ul className="mt-4 divide-y divide-line-strong/60">
                {(showAll ? recent : recent.slice(0, 7)).map((a: Attempt) => (
                  <li key={a.id}>
                    <Link href={`/results/${a.id}`} className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-3 transition hover:bg-surface">
                      <span className={`grid h-10 w-14 shrink-0 place-items-center rounded-full font-mono text-sm font-medium tabular-nums ${scoreTone(a.percent)}`}>
                        {a.percent}%
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{a.title}</span>
                        <span className="block text-xs text-muted">
                          {formatWhen(a.submittedAt)} · {a.correct}/{a.total} correct
                          {a.mode === "practice" ? " · study" : ""}
                        </span>
                      </span>
                      <Icon name="chevronRight" className="size-4 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
              {recent.length > 7 && (
                <button type="button" className="btn-ghost mt-3 self-start" onClick={() => setShowAll((s) => !s)}>
                  {showAll ? "Show fewer" : `Show all ${recent.length}`}
                </button>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
