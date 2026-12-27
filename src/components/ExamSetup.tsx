"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { SessionExpired, useGuest } from "@/components/GuestProvider";
import { Glyph } from "@/components/Glyph";
import { Icon } from "@/components/Icon";
import { useLaunchExam } from "@/components/useLaunchExam";
import { countBySubject, getSubject, getTopic, subjects, topics } from "@/lib/bank";
import {
  analyseHistory,
  buildPool,
  defaultTitle,
  rulesOf,
  subjectsOf,
  type ExamConfig,
  type ExplainWhen,
  type Focus,
  type History,
  type Scoring,
} from "@/lib/exam";
import { baseConfig, findPlan, presets, suggestions, type Plan } from "@/lib/plans";
import { useGuestData } from "@/lib/store";

const COUNTS = [10, 20, 50, 100] as const;
const TIMERS = [
  { seconds: 90, label: "90 s" },
  { seconds: 60, label: "1 min" },
  { seconds: 45, label: "45 s" },
  { seconds: 30, label: "30 s" },
  { seconds: 0, label: "No timer" },
];
const EXPLAIN: { id: ExplainWhen; label: string }[] = [
  { id: "always", label: "After every question" },
  { id: "missed", label: "Only when I get it wrong" },
  { id: "end", label: "At the end only" },
];

/** Everything the builder edits. Turned into an ExamConfig by `toConfig`. */
interface Draft {
  subjects: string[];
  /** Selected topic ids, within the chosen subjects. */
  selected: string[];
  focus: Focus;
  count: number | "all";
  seconds: number;
  shuffle: boolean;
  skipLow: boolean;
  scoring: Scoring;
  explain: ExplainWhen;
  balance: boolean;
  /** Kept from a loaded preset or suggestion until the candidate changes something. */
  title?: string;
}

const isPillCount = (c: Draft["count"]) => c === "all" || (COUNTS as readonly number[]).includes(c);
const countTextOf = (c: Draft["count"]) => (isPillCount(c) ? "" : String(c));

const topicsFor = (subs: string[]) => (subs.length ? topics.filter((t) => subs.includes(t.subject)) : topics);

function draftFrom(config: ExamConfig): Draft {
  const subs = subjectsOf(config);
  const rules = rulesOf(config);
  return {
    subjects: subs,
    selected: config.topics.length ? config.topics : topicsFor(subs).map((t) => t.id),
    focus: config.focus,
    count: config.count,
    seconds: config.secondsPerQuestion,
    shuffle: config.shuffle,
    skipLow: config.skipLowConfidence,
    scoring: rules.scoring,
    explain: config.explain ?? (rules.scoring === "instant" ? "always" : "end"),
    balance: !!config.balance,
    title: config.title,
  };
}

function toConfig(d: Draft): ExamConfig {
  const subTopics = topicsFor(d.subjects);
  const allTopics = subTopics.every((t) => d.selected.includes(t.id));
  return {
    ...baseConfig,
    mode: d.scoring === "instant" ? "practice" : "exam",
    subjects: d.subjects,
    topics: allTopics ? [] : d.selected,
    focus: d.focus,
    secondsPerQuestion: d.seconds,
    shuffle: d.shuffle,
    skipLowConfidence: d.skipLow,
    scoring: d.scoring,
    explain: d.scoring === "end" ? "end" : d.explain,
    balance: d.balance,
    count: 0,
    title: d.title,
  };
}

function Section({ title, hint, action, children }: { title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface-2 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Pill({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
        on ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-6 py-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={on} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-line-strong transition peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

function Choice({ on, onClick, icon, title, body }: { on: boolean; onClick: () => void; icon: "timer" | "lightning"; title: string; body: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex gap-4 rounded-2xl border p-4 text-left transition ${
        on ? "border-charcoal bg-charcoal text-white" : "border-line bg-surface hover:border-line-strong"
      }`}
    >
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${on ? "bg-lime text-lime-ink" : "bg-surface-2 text-ink-2"}`}>
        <Glyph name={icon} className="size-6" />
      </span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className={`mt-0.5 block text-sm ${on ? "text-white/70" : "text-muted"}`}>{body}</span>
      </span>
    </button>
  );
}

function PlanCard({ plan, onStart, onCustomise, coach }: { plan: Plan; onStart: () => void; onCustomise: () => void; coach?: boolean }) {
  return (
    <div className={`flex flex-col rounded-2xl p-5 ${coach ? "border border-line bg-surface" : "bg-surface-2"} ${plan.disabled ? "opacity-55" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="tile size-10 shrink-0 shadow-none">
          <Glyph name={plan.icon} className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="leading-tight font-medium">{plan.title}</p>
          <p className="mt-1 text-xs text-muted">{plan.detail}</p>
        </div>
      </div>
      {plan.why && (
        <p className="mt-4 flex gap-2 rounded-xl bg-lime-soft px-3 py-2.5 text-sm text-ink-2">
          <Glyph name="sparkle" className="mt-0.5 size-4 shrink-0" />
          {plan.why}
        </p>
      )}
      <div className="mt-auto flex gap-2 pt-4">
        <button type="button" className="btn-primary flex-1 px-4 py-2" disabled={plan.disabled} onClick={onStart}>
          Start
        </button>
        <button type="button" className="btn-ghost flex-1 px-4 py-2" disabled={plan.disabled} onClick={onCustomise}>
          Customise
        </button>
      </div>
    </div>
  );
}

export function ExamSetup({ initialTopic, initialSubject, initialPlan }: { initialTopic?: string; initialSubject?: string; initialPlan?: string }) {
  const guest = useGuest();
  if (!guest) return <SessionExpired />;
  const topic = initialTopic ? getTopic(initialTopic) : undefined;
  const subject = topic?.subject ?? (initialSubject && getSubject(initialSubject) ? initialSubject : "");
  // Keyed so following a sidebar link to another subject starts from a fresh form.
  return (
    <SetupFor
      key={`${subject}:${topic?.id ?? ""}:${initialPlan ?? ""}`}
      guestId={guest.id}
      initialTopic={topic?.id}
      initialSubject={subject}
      initialPlan={initialPlan}
    />
  );
}

function SetupFor({ guestId, initialTopic, initialSubject, initialPlan }: { guestId: string; initialTopic?: string; initialSubject: string; initialPlan?: string }) {
  const data = useGuestData(guestId);
  const attempts = data?.attempts;
  const history = useMemo(() => analyseHistory(attempts ?? []), [attempts]);

  if (!data) return <div className="mx-auto h-[70vh] max-w-7xl animate-pulse px-4 py-4 sm:px-6 sm:py-6"><div className="h-full rounded-[1.75rem] bg-line/40" /></div>;

  const plan = initialPlan ? findPlan(initialPlan, history) : undefined;
  const start: ExamConfig = plan
    ? plan.config
    : {
        ...baseConfig,
        subjects: initialSubject ? [initialSubject] : [],
        topics: initialTopic ? [initialTopic] : [],
        count: 50,
      };
  const initial = draftFrom(start);
  // Coming from a topic link: offer the whole topic.
  if (initialTopic && !plan) initial.count = "all";
  return <Builder guestId={guestId} history={history} hasActive={!!data.active} initial={initial} />;
}

function Builder({ guestId, history, hasActive, initial }: { guestId: string; history: History; hasActive: boolean; initial: Draft }) {
  const { launch, dialog } = useLaunchExam(guestId, history, hasActive);
  const [d, setDraft] = useState<Draft>(initial);
  // The custom count box keeps its own text, so typing "100" doesn't clear itself at "10".
  const [countText, setCountText] = useState(() => countTextOf(initial.count));
  const builderRef = useRef<HTMLDivElement>(null);
  const edit = (patch: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...patch, title: undefined }));

  const coach = useMemo(() => suggestions(history), [history]);
  const ready = useMemo(() => presets(history), [history]);
  const subjectCounts = useMemo(() => countBySubject(), []);

  const subjectTopics = topicsFor(d.subjects);
  const allTopics = subjectTopics.every((t) => d.selected.includes(t.id));
  const config = toConfig(d);
  const pool = buildPool(config, history);
  const topicCount = (id: string) => buildPool({ ...config, topics: [id] }, history).length;
  const focusCount = (f: Focus) => buildPool({ ...config, focus: f }, history).length;
  const n = d.count === "all" ? pool.length : Math.min(d.count, pool.length);
  const minutes = d.seconds > 0 ? Math.ceil((n * d.seconds) / 60) : null;
  const finalConfig = { ...config, count: n };
  const mixed = d.subjects.length !== 1;

  const toggleSubject = (id: string) => {
    const next = d.subjects.includes(id) ? d.subjects.filter((s) => s !== id) : [...d.subjects, id];
    // Every subject picked is the same as "all".
    const subs = next.length === subjects.length ? [] : next;
    edit({ subjects: subs, selected: topicsFor(subs).map((t) => t.id) });
  };
  const toggleTopic = (id: string) =>
    edit({ selected: d.selected.includes(id) ? d.selected.filter((t) => t !== id) : [...d.selected, id] });

  const customise = (p: Plan) => {
    const next = draftFrom(p.config);
    setDraft(next);
    setCountText(countTextOf(next.count));
    builderRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const explainLabel = d.scoring === "end" ? "At the end" : EXPLAIN.find((e) => e.id === d.explain)?.label;

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      {dialog}
      <section className="sky rounded-[1.75rem] px-6 py-8 sm:px-10 sm:py-10">
        <Link href="/dashboard" className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-3 py-1.5 text-sm text-ink-2 shadow-sm hover:text-ink dark:bg-white/10">
          <Icon name="chevronLeft" className="size-4" /> Dashboard
        </Link>
        <h1 className="mt-5 text-4xl tracking-[-0.03em] sm:text-5xl">
          Set Your{" "}
          <span className="tile size-10 align-middle sm:size-12" style={{ transform: "rotate(-6deg)" }}>
            <Glyph name="checklist" className="size-[56%]" />
          </span>{" "}
          Paper
        </h1>
        <p className="mt-3 max-w-2xl text-[17px] text-ink-2">
          Take a suggestion from your coach, start a preset, or write your own rules: how it&apos;s marked, when answers are explained, the clock, and which subjects to mix.
        </p>
      </section>

      {/* Smart coach */}
      <section className="mt-4 rounded-2xl bg-surface-2 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl">Suggested for you</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-3 py-1 text-xs font-medium text-white">
            <Glyph name="sparkle" className="size-3.5 text-lime" /> Smart coach
          </span>
          <p className="w-full text-sm text-muted sm:ml-auto sm:w-auto">
            {history.attempts === 0 ? "Built for a first session." : `Based on your last ${history.attempts === 1 ? "paper" : `${history.attempts} papers`}.`}
          </p>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {coach.map((p) => (
            <PlanCard key={p.id} plan={p} coach onStart={() => launch(p.config)} onCustomise={() => customise(p)} />
          ))}
          {coach.length === 0 && <p className="text-sm text-muted">Sit a paper or two and the coach will suggest what to practise next.</p>}
        </div>
      </section>

      {/* Presets */}
      <section className="mt-4">
        <h2 className="px-1 text-xl">Presets</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ready.map((p) => (
            <PlanCard key={p.id} plan={p} onStart={() => launch(p.config)} onCustomise={() => customise(p)} />
          ))}
        </div>
      </section>

      <div ref={builderRef} className="scroll-mt-4 pt-8">
        <h2 className="px-1 text-2xl sm:text-3xl">Or write your own rules</h2>
        <p className="mt-1 px-1 text-sm text-muted">Every setting below can be mixed with any other.</p>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Section title="Marking" hint="When you find out whether you got it right.">
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice
                on={d.scoring === "instant"}
                onClick={() => edit({ scoring: "instant", explain: d.explain === "end" ? "always" : d.explain })}
                icon="lightning"
                title="As I answer"
                body="Each answer is marked straight away and locked in. A running score shows at the top."
              />
              <Choice
                on={d.scoring === "end"}
                onClick={() => edit({ scoring: "end" })}
                icon="timer"
                title="When I submit"
                body="Change answers and flag questions freely, then see your score at the end, like the real CBT."
              />
            </div>

            <p className="mt-6 text-sm font-medium">Explanations</p>
            <p className="text-xs text-muted">The explanation, textbook reference and the papers each question appeared in.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {EXPLAIN.map((e) => (
                <Pill
                  key={e.id}
                  on={(d.scoring === "end" ? "end" : d.explain) === e.id}
                  disabled={d.scoring === "end" && e.id !== "end"}
                  onClick={() => edit({ explain: e.id })}
                >
                  {e.label}
                </Pill>
              ))}
            </div>
            {d.scoring === "end" && (
              <p className="mt-2 text-xs text-muted">Explanations during the test need marking as you answer, or they would give answers away.</p>
            )}

            <p className="mt-6 text-sm font-medium">Timer</p>
            <p className="text-xs text-muted">Per question, added up into one clock for the whole paper.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TIMERS.map((t) => (
                <Pill key={t.seconds} on={d.seconds === t.seconds} onClick={() => edit({ seconds: t.seconds })}>
                  {t.label}
                </Pill>
              ))}
            </div>
          </Section>

          <Section title="Subjects" hint="Pick one subject, several, or all of them.">
            <div className="flex flex-wrap gap-2">
              <Pill on={d.subjects.length === 0} onClick={() => edit({ subjects: [], selected: topics.map((t) => t.id) })}>
                All subjects
              </Pill>
              {subjects.map((s) => (
                <Pill key={s.id} on={d.subjects.includes(s.id)} onClick={() => toggleSubject(s.id)} disabled={!subjectCounts[s.id]}>
                  {s.short} <span className="opacity-60">· {subjectCounts[s.id] ?? 0}</span>
                </Pill>
              ))}
            </div>
            {mixed && (
              <div className="mt-4 border-t border-line-strong/60">
                <Toggle
                  on={d.balance}
                  onChange={(v) => edit({ balance: v })}
                  label="Mix subjects evenly"
                  hint="Off draws in proportion to each subject's size; on gives each subject an equal share."
                />
              </div>
            )}
          </Section>

          <Section
            title="Topics"
            hint={allTopics ? "All topics included." : `${d.selected.length} of ${subjectTopics.length} topics selected.`}
            action={
              <button
                type="button"
                className="btn-ghost px-4 py-1.5"
                onClick={() => edit({ selected: allTopics ? [] : subjectTopics.map((t) => t.id) })}
              >
                {allTopics ? "Clear all" : "Select all"}
              </button>
            }
          >
            <div className="grid gap-2 sm:grid-cols-2">
              {subjectTopics.map((t) => {
                const on = d.selected.includes(t.id);
                const c = topicCount(t.id);
                if (d.subjects.length === 0 && c === 0 && !on) return null;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggleTopic(t.id)}
                    className={`flex items-center gap-3 rounded-xl border bg-surface px-3.5 py-3 text-left text-sm transition ${
                      on ? "border-ink/40" : "border-line opacity-75 hover:border-line-strong hover:opacity-100"
                    }`}
                  >
                    <span className={`grid size-5 shrink-0 place-items-center rounded-md border transition ${on ? "border-lime bg-lime text-lime-ink" : "border-line-strong bg-surface"}`}>
                      {on && <Icon name="check" className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1 leading-snug">{t.name}</span>
                    <span className="font-mono text-xs text-muted tabular-nums">{c}</span>
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Questions">
            <p className="text-sm font-medium">Which questions</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Pill on={d.focus === "all"} onClick={() => edit({ focus: "all" })}>
                Any ({focusCount("all")})
              </Pill>
              <Pill on={d.focus === "unseen"} onClick={() => edit({ focus: "unseen" })}>
                Not seen yet ({focusCount("unseen")})
              </Pill>
              <Pill on={d.focus === "missed"} onClick={() => edit({ focus: "missed" })} disabled={history.missed.length === 0}>
                Got wrong before ({focusCount("missed")})
              </Pill>
            </div>

            <p className="mt-6 text-sm font-medium">How many</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {COUNTS.map((c) => (
                <Pill key={c} on={d.count === c && !countText} onClick={() => { edit({ count: c }); setCountText(""); }} disabled={pool.length > 0 && c > pool.length && d.count !== c}>
                  {c}
                </Pill>
              ))}
              <Pill on={d.count === "all" && !countText} onClick={() => { edit({ count: "all" }); setCountText(""); }}>
                All {pool.length}
              </Pill>
              <label className={`flex items-center gap-2 rounded-full border py-1 pr-4 pl-1 text-sm ${countText ? "border-brand text-ink" : "border-line text-ink-2"} bg-surface`}>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, pool.length)}
                  inputMode="numeric"
                  value={countText}
                  placeholder="Any"
                  onChange={(e) => {
                    setCountText(e.target.value);
                    const v = parseInt(e.target.value, 10);
                    if (v > 0) edit({ count: v });
                  }}
                  className="w-16 rounded-full bg-surface-2 px-2 py-1 text-center font-mono text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  aria-label="Custom number of questions"
                />
                questions
              </label>
            </div>

            <div className="mt-4 divide-y divide-line-strong/60 border-t border-line-strong/60">
              <Toggle on={d.shuffle} onChange={(v) => edit({ shuffle: v })} label="Shuffle questions" hint="Off keeps them in topic order." />
              <Toggle
                on={d.skipLow}
                onChange={(v) => edit({ skipLow: v })}
                label="Skip low-confidence questions"
                hint="Leaves out items that are ambiguous or badly worded in the source papers."
              />
            </div>
          </Section>
        </div>

        <aside className="sticky top-6 overflow-hidden rounded-2xl bg-surface-2 p-2">
          <div className="rounded-xl bg-charcoal p-6 text-white">
            <p className="text-sm text-white/70">Your paper</p>
            <p className="mt-1 text-2xl leading-tight font-medium tracking-tight">{defaultTitle(finalConfig)}</p>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div>
                <p className="text-5xl font-medium tracking-[-0.04em] tabular-nums">{n}</p>
                <p className="text-sm text-white/70">questions</p>
              </div>
              <div>
                <p className="text-5xl font-medium tracking-[-0.04em] tabular-nums">{minutes ?? "∞"}</p>
                <p className="text-sm text-white/70">{minutes ? "minutes" : "no time limit"}</p>
              </div>
            </div>
          </div>
          <dl className="space-y-3 p-5 text-sm">
            {[
              ["Marking", d.scoring === "instant" ? "As I answer" : "When I submit"],
              ["Explanations", explainLabel],
              ["Timer", d.seconds ? `${d.seconds} s per question` : "None"],
              [
                "Subjects",
                d.subjects.length === 0
                  ? `All${d.balance ? ", evenly" : ""}`
                  : d.subjects.length === 1
                    ? getSubject(d.subjects[0])?.short
                    : `${d.subjects.length} subjects${d.balance ? ", evenly" : ""}`,
              ],
              ["Topics", allTopics ? "All topics" : d.selected.length === 1 ? getTopic(d.selected[0])?.short : `${d.selected.length} topics`],
              ["Questions", d.focus === "all" ? "Any" : d.focus === "unseen" ? "Not seen yet" : "Got wrong before"],
              ["Order", d.shuffle ? "Shuffled" : "By topic"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
            <button type="button" className="btn-primary mt-3 w-full py-3.5 text-[15px]" disabled={n === 0} onClick={() => launch(finalConfig)}>
              Start paper <Icon name="arrowRight" className="size-4" strokeWidth={2.25} />
            </button>
            {n === 0 && (
              <p className="text-center text-xs text-bad">
                {d.selected.length === 0 ? "Pick at least one topic." : "No questions match these settings."}
              </p>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
}
