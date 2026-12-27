import { Icon } from "@/components/Icon";
import { paperName, type Question } from "@/lib/bank";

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

/** Verdict, explanation, reference and sources for one question. */
export function Explanation({ q, pick }: { q: Question; pick?: string }) {
  const ok = pick !== undefined && q.answer.includes(pick);
  return (
    <div className="space-y-3 text-[15px] leading-relaxed">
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
      <p className="text-ink-2">{q.explanation}</p>
      <dl className="grid gap-x-4 gap-y-1 text-sm text-muted sm:grid-cols-[max-content_1fr]">
        {q.reference && (
          <>
            <dt className="font-medium text-ink-2">Reference</dt>
            <dd>{q.reference}</dd>
          </>
        )}
        {q.papers.length > 0 && (
          <>
            <dt className="font-medium text-ink-2">Appeared in</dt>
            <dd>{q.papers.map(paperName).join(" · ")}</dd>
          </>
        )}
        {q.note && (
          <>
            <dt className="font-medium text-ink-2">Note</dt>
            <dd>{q.note}</dd>
          </>
        )}
      </dl>
    </div>
  );
}
