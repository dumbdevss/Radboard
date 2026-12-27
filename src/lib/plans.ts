import type { GlyphName } from "@/components/Glyph";
import { countBySubject, getQuestion, getSubject, getTopic, subjectOf, subjects } from "./bank";
import type { ExamConfig, History } from "./exam";

/**
 * Ready-made tests. Presets are fixed; suggestions come from the smart coach, which reads the
 * candidate's history (no AI service involved) and says why it suggests each one.
 * Every plan is a full ExamConfig, so the setup screen can load it as a starting point to customise.
 */
export interface Plan {
  id: string;
  icon: GlyphName;
  title: string;
  /** Short line: size, time, rules. */
  detail: string;
  /** Suggestions only: why the coach picked it, in the candidate's terms. */
  why?: string;
  config: ExamConfig;
  disabled?: boolean;
}

export const baseConfig: ExamConfig = {
  mode: "exam",
  topics: [],
  count: 50,
  secondsPerQuestion: 60,
  shuffle: true,
  focus: "all",
  skipLowConfidence: false,
  scoring: "end",
  explain: "end",
};

const study: Partial<ExamConfig> = { mode: "practice", scoring: "instant", explain: "always", secondsPerQuestion: 0 };
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const pct = (correct: number, answered: number) => Math.round((100 * correct) / answered);

export function presets(history: History): Plan[] {
  const missed = history.missed.length;
  return [
    {
      id: "full-mock",
      icon: "timer",
      title: "Full mock exam",
      detail: "100 questions · 100 min · all subjects, evenly · scored at the end",
      config: { ...baseConfig, count: 100, balance: true, title: "Full mock exam" },
    },
    {
      id: "quick",
      icon: "lightning",
      title: "Quick test",
      detail: "20 questions · 20 min · scored at the end",
      config: { ...baseConfig, count: 20, title: "Quick test" },
    },
    {
      id: "study",
      icon: "books",
      title: "Study mode",
      detail: "25 questions · untimed · marked and explained as you go",
      config: { ...baseConfig, ...study, count: 25, title: "Study session" },
    },
    {
      id: "speed",
      icon: "exam",
      title: "Speed drill",
      detail: "20 questions · 30 s each · marked as you go, misses explained",
      config: { ...baseConfig, mode: "practice", scoring: "instant", explain: "missed", secondsPerQuestion: 30, count: 20, title: "Speed drill" },
    },
    {
      id: "mistakes",
      icon: "retry",
      title: "Retry mistakes",
      detail: missed ? `${plural(missed, "question")} you got wrong · explained as you go` : "Nothing to retry yet",
      config: { ...baseConfig, ...study, focus: "missed", count: Math.max(missed, 1), title: "Retry mistakes" },
      disabled: missed === 0,
    },
  ];
}

/** Up to three tests the coach recommends next, most useful first. */
export function suggestions(history: History): Plan[] {
  const totals = countBySubject();
  const live = subjects.filter((s) => totals[s.id] > 0);

  if (history.seen.size === 0) {
    const biggest = [...live].sort((a, b) => totals[b.id] - totals[a.id])[0];
    return [
      {
        id: "diagnostic",
        icon: "chart",
        title: "Diagnostic test",
        detail: `${live.length * 5} questions · 5 from each subject · untimed · misses explained`,
        why: "You haven't answered anything yet. A short spread across every subject shows where you stand.",
        config: { ...baseConfig, mode: "practice", scoring: "instant", explain: "missed", secondsPerQuestion: 0, count: live.length * 5, balance: true, title: "Diagnostic test" },
      },
      biggest && {
        id: `learn-${biggest.id}`,
        icon: "books",
        title: `Learn ${biggest.short}`,
        detail: "15 questions · untimed · every answer explained",
        why: `${biggest.short} is the biggest paper (${totals[biggest.id]} questions), so it pays to start there.`,
        config: { ...baseConfig, ...study, subjects: [biggest.id], count: 15, title: `Learn · ${biggest.short}` },
      },
    ].filter(Boolean) as Plan[];
  }

  const out: Plan[] = [];

  // Weakest topics with enough answers to judge.
  const weak = Object.entries(history.topicStats)
    .filter(([, s]) => s.answered >= 3 && pct(s.correct, s.answered) < 70)
    .sort(([, a], [, b]) => a.correct / a.answered - b.correct / b.answered)
    .slice(0, 3);
  if (weak.length) {
    const names = weak.map(([id, s]) => `${pct(s.correct, s.answered)}% in ${getTopic(id)?.short ?? id}`);
    out.push({
      id: "weak-topics",
      icon: "lightning",
      title: weak.length === 1 ? `Fix ${getTopic(weak[0][0])?.short}` : "Fix your weak topics",
      detail: "20 questions · untimed · every answer explained",
      why: `You're scoring ${names.join(", ")}.`,
      config: { ...baseConfig, ...study, topics: weak.map(([id]) => id), count: 20, title: "Weak topics" },
    });
  }

  // Mistakes to clear.
  if (history.missed.length >= 3) {
    out.push({
      id: "clear-mistakes",
      icon: "retry",
      title: `Clear ${plural(history.missed.length, "mistake")}`,
      detail: "Only questions you got wrong · explained as you go",
      why: "You got these wrong the last time you saw them. Getting them right once is the fastest score gain.",
      config: { ...baseConfig, ...study, focus: "missed", count: history.missed.length, title: "Clear mistakes" },
    });
  }

  // Least-covered subject.
  const seenBySubject: Record<string, number> = {};
  for (const id of history.seen) {
    const q = getQuestion(id);
    if (q) seenBySubject[subjectOf(q)] = (seenBySubject[subjectOf(q)] ?? 0) + 1;
  }
  const leastSeen = [...live].sort((a, b) => (seenBySubject[a.id] ?? 0) / totals[a.id] - (seenBySubject[b.id] ?? 0) / totals[b.id])[0];
  if (leastSeen) {
    const covered = Math.round((100 * (seenBySubject[leastSeen.id] ?? 0)) / totals[leastSeen.id]);
    if (covered < 80) {
      out.push({
        id: `explore-${leastSeen.id}`,
        icon: "sparkle",
        title: `Explore ${leastSeen.short}`,
        detail: "20 new questions · untimed · misses explained",
        why: `You've only seen ${covered}% of its ${totals[leastSeen.id]} questions.`,
        config: { ...baseConfig, mode: "practice", scoring: "instant", explain: "missed", secondsPerQuestion: 0, subjects: [leastSeen.id], focus: "unseen", count: 20, title: `Explore · ${leastSeen.short}` },
      });
    }
  }

  // Ready for the real thing?
  if (history.averagePercent !== null && history.averagePercent >= 60 && history.seen.size >= 100) {
    out.push({
      id: "readiness",
      icon: "trophy",
      title: "Exam readiness check",
      detail: "100 questions · 100 min · scored at the end",
      why: `Your average is ${history.averagePercent}%. A full timed mock tells you if it holds under exam pressure.`,
      config: { ...baseConfig, count: 100, balance: true, title: "Readiness check" },
    });
  } else {
    // Weakest subject by accuracy.
    const weakest = Object.entries(history.subjectStats)
      .filter(([, s]) => s.answered >= 10)
      .sort(([, a], [, b]) => a.correct / a.answered - b.correct / b.answered)[0];
    if (weakest && pct(weakest[1].correct, weakest[1].answered) < 60) {
      const s = getSubject(weakest[0]);
      if (s)
        out.push({
          id: `shore-${s.id}`,
          icon: "shield",
          title: `Shore up ${s.short}`,
          detail: "25 questions · untimed · every answer explained",
          why: `It's your weakest subject at ${pct(weakest[1].correct, weakest[1].answered)}%.`,
          config: { ...baseConfig, ...study, subjects: [s.id], count: 25, title: `Shore up · ${s.short}` },
        });
    }
  }

  return out.slice(0, 3);
}

/** Find a preset or suggestion by id (used by /setup?plan=…). */
export function findPlan(id: string, history: History): Plan | undefined {
  return [...suggestions(history), ...presets(history)].find((p) => p.id === id);
}
