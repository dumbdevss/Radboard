"use client";

import { Suspense, use } from "react";
import { Icon } from "@/components/Icon";
import { appearancesOf, paperLabel, type Question } from "@/lib/bank";
import { explanationsFor, type Detail, type Reference } from "@/lib/explain";

export function ConfidenceBadge({ level }: { level: Question["confidence"] }) {
  if (level === "high") return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        level === "low" ? "bg-flag-soft text-flag" : "bg-lime-soft text-ink-2"
      }`}
      title={
        level === "low"
          ? "This question is ambiguous or badly worded. Confirm the answer with your lecturer."
          : "The answer is well supported but the wording leaves some room for doubt."
      }
    >
      {level === "low" && <Icon name="alert" className="size-3.5" strokeWidth={2} />}
      {level === "low" ? "Low confidence: check with your lecturer" : "Medium confidence"}
    </span>
  );
}

export function answerText(q: Question) {
  return q.answer.map((l) => `${l}. ${q.options[l] ?? ""}`).join("  or  ");
}

/** Verdict, then two parts: the explanation (why, why not, read more) and where the question appeared. */
export function Explanation({ q, pick }: { q: Question; pick?: string }) {
  const ok = pick !== undefined && q.answer.includes(pick);
  return (
    <div className="space-y-4 text-[15px] leading-relaxed">
      <div className="flex flex-wrap items-center gap-2">
        {pick === undefined ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-muted">Not answered</span>
        ) : ok ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-ok">
            <Icon name="check" className="size-4" strokeWidth={2.5} /> Correct
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-medium text-bad">
            <Icon name="x" className="size-4" strokeWidth={2.5} /> Incorrect
          </span>
        )}
        <ConfidenceBadge level={q.confidence} />
      </div>
      {!ok && (
        <p className="text-ink-2">
          <span className="font-medium text-ink">{q.answer.length > 1 ? "Accepted answers: " : "Correct answer: "}</span>
          {answerText(q)}
        </p>
      )}

      <Suspense fallback={<ExplanationBody q={q} pick={pick} />}>
        <DetailedExplanation q={q} pick={pick} />
      </Suspense>

      <ExamHistory q={q} />
    </div>
  );
}

function DetailedExplanation({ q, pick }: { q: Question; pick?: string }) {
  const detail = use(explanationsFor(q))[String(q.id)];
  return <ExplanationBody q={q} pick={pick} detail={detail} />;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h4 className="text-xs font-semibold tracking-wide text-muted uppercase">{children}</h4>;
}

/** Part 1: why the answer is right, why the others are wrong, and where to read more. */
function ExplanationBody({ q, pick, detail }: { q: Question; pick?: string; detail?: Detail }) {
  const keyed = q.answer.join(" / ");
  const others = Object.keys(q.options).filter((l) => !q.answer.includes(l));
  const references: Reference[] = detail?.references?.length ? detail.references : q.reference ? [{ source: q.reference }] : [];

  return (
    <section className="space-y-4 rounded-2xl border border-line p-4 sm:p-5">
      <div>
        <SectionTitle>Why {keyed} is correct</SectionTitle>
        <p className="mt-1.5 text-ink-2">{detail?.why ?? q.explanation}</p>
      </div>

      {detail && others.length > 0 && (
        <div>
          <SectionTitle>Why the other options are wrong</SectionTitle>
          <ul className="mt-2 space-y-2">
            {others.map((l) => (
              <li key={l} className={`flex gap-3 rounded-xl px-3 py-2 ${pick === l ? "bg-bad-soft" : "bg-surface-2/60"}`}>
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-xs font-semibold text-ink-2">{l}</span>
                <span className="min-w-0 text-sm">
                  <span className="font-medium text-ink">{q.options[l]}</span>
                  {pick === l && <span className="ml-2 text-xs font-medium text-bad">Your answer</span>}
                  {detail.options[l] && <span className="mt-0.5 block text-ink-2">{detail.options[l]}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* One caution at most: the detailed explanation's flag supersedes the older note about the key. */}
      {(detail?.flag ?? q.note) && (
        <p className="flex gap-2 rounded-xl bg-flag-soft px-3 py-2 text-sm text-ink-2">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-flag" />
          <span>
            <span className="font-medium text-ink">{detail?.flag ? "Check this one: " : "Note: "}</span>
            {detail?.flag ?? q.note}
          </span>
        </p>
      )}

      {references.length > 0 && (
        <div>
          <SectionTitle>Read more</SectionTitle>
          <ol className="mt-1.5 space-y-1 text-sm text-ink-2">
            {references.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-muted">{i + 1}.</span>
                <span>
                  <span className="font-medium text-ink">{r.source}</span>
                  {r.section && <span className="text-muted"> — {r.section}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

/** Part 2: the past exams this question appeared in. */
function ExamHistory({ q }: { q: Question }) {
  const papers = appearancesOf(q);
  if (!papers.length) return null;
  return (
    <section className="rounded-2xl bg-surface-2/60 p-4 sm:p-5">
      <SectionTitle>
        Appeared in {papers.length} past exam{papers.length === 1 ? "" : "s"}
      </SectionTitle>
      <ul className="mt-2 space-y-1 text-sm">
        {papers.map((p) => (
          <li key={p.code} className={`flex items-center gap-2 ${p.school ? "text-ink-2" : "text-muted"}`}>
            <Icon name="book" className="size-3.5 shrink-0 text-muted" />
            {paperLabel(p)}
          </li>
        ))}
      </ul>
    </section>
  );
}
