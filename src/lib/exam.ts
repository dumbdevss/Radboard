import {
  getQuestion,
  getSubject,
  getTopic,
  subjectOf,
  subjects,
  isCorrect,
  isScorable,
  scorableQuestions,
  topics,
  type Question,
} from "./bank";

export type Mode = "exam" | "practice";
export type Focus = "all" | "unseen" | "missed";
/** When answers are marked: straight away, or only once the paper is submitted. */
export type Scoring = "instant" | "end";
/** When the explanation, reference and sources show during the test. */
export type ExplainWhen = "always" | "missed" | "end";

export interface ExamConfig {
  /** Kept for labels and older saved papers. New papers derive it from `scoring` (see `rulesOf`). */
  mode: Mode;
  /** Subject id, or empty for every subject. Older papers only; new ones use `subjects`. */
  subject?: string;
  /** Subject ids ("domains") to draw from. Empty or missing means every subject. */
  subjects?: string[];
  /** Spread questions evenly across the chosen subjects instead of in proportion to their size. */
  balance?: boolean;
  scoring?: Scoring;
  explain?: ExplainWhen;
  /** Topic ids. Empty means every topic (of the subject, if one is set). */
  topics: string[];
  count: number;
  /** 0 means untimed. */
  secondsPerQuestion: number;
  shuffle: boolean;
  focus: Focus;
  skipLowConfidence: boolean;
  /** A fixed set of questions (for example, a retake of missed ones). Skips the topic and focus filters. */
  questionIds?: number[];
  title?: string;
}

export interface Rules {
  scoring: Scoring;
  /** Always "end" when scoring is "end": an explanation would give the answer away. */
  explain: ExplainWhen;
  timed: boolean;
}

/** The rules a paper runs under. Papers saved before rules existed fall back to their mode. */
export function rulesOf(config: ExamConfig): Rules {
  const scoring = config.scoring ?? (config.mode === "practice" ? "instant" : "end");
  const explain = scoring === "end" ? "end" : (config.explain ?? "always");
  return { scoring, explain, timed: config.secondsPerQuestion > 0 };
}

/** Subjects a config draws from; empty means all. */
export function subjectsOf(config: ExamConfig): string[] {
  if (config.subjects?.length) return config.subjects;
  return config.subject ? [config.subject] : [];
}

export interface ExamSession {
  id: string;
  title: string;
  mode: Mode;
  questionIds: number[];
  /** Question id → picked letter. */
  answers: Record<string, string>;
  flags: number[];
  /** Index into questionIds. */
  current: number;
  startedAt: number;
  /** Deadline in epoch ms, or null when untimed. */
  endsAt: number | null;
  config: ExamConfig;
}

export interface Attempt extends ExamSession {
  submittedAt: number;
  timedOut: boolean;
  correct: number;
  wrong: number;
  unanswered: number;
  total: number;
  percent: number;
}

export interface History {
  attempts: number;
  averagePercent: number | null;
  bestPercent: number | null;
  /** Questions answered at least once. */
  seen: Set<number>;
  /** Questions whose most recent answer was wrong. */
  missed: number[];
  topicStats: Record<string, { answered: number; correct: number }>;
  subjectStats: Record<string, { answered: number; correct: number }>;
}

export function analyseHistory(attempts: Attempt[]): History {
  const ordered = [...attempts].sort((a, b) => a.submittedAt - b.submittedAt);
  const latest = new Map<number, boolean>();
  const topicStats: History["topicStats"] = {};
  const subjectStats: History["subjectStats"] = {};
  for (const t of topics) topicStats[t.id] = { answered: 0, correct: 0 };
  for (const s of subjects) subjectStats[s.id] = { answered: 0, correct: 0 };

  for (const attempt of ordered) {
    for (const id of attempt.questionIds) {
      const q = getQuestion(id);
      const pick = attempt.answers[id];
      if (!q || pick === undefined) continue;
      const ok = isCorrect(q, pick);
      latest.set(id, ok);
      const stat = (topicStats[q.topic] ??= { answered: 0, correct: 0 });
      stat.answered++;
      if (ok) stat.correct++;
      const sub = (subjectStats[subjectOf(q)] ??= { answered: 0, correct: 0 });
      sub.answered++;
      if (ok) sub.correct++;
    }
  }

  const exams = attempts.filter((a) => a.total > 0);
  return {
    attempts: attempts.length,
    averagePercent: exams.length
      ? Math.round(exams.reduce((s, a) => s + a.percent, 0) / exams.length)
      : null,
    bestPercent: exams.length ? Math.max(...exams.map((a) => a.percent)) : null,
    seen: new Set(latest.keys()),
    missed: [...latest].filter(([, ok]) => !ok).map(([id]) => id),
    topicStats,
    subjectStats,
  };
}

/** Questions that match a config, before the count is applied. */
export function buildPool(config: ExamConfig, history: History): Question[] {
  if (config.questionIds) {
    return config.questionIds
      .map(getQuestion)
      .filter((q): q is Question => !!q && isScorable(q));
  }
  const missed = new Set(history.missed);
  const subs = subjectsOf(config);
  return scorableQuestions.filter(
    (q) =>
      (subs.length === 0 || subs.includes(subjectOf(q))) &&
      (config.topics.length === 0 || config.topics.includes(q.topic)) &&
      !(config.skipLowConfidence && q.confidence === "low") &&
      (config.focus !== "unseen" || !history.seen.has(q.id)) &&
      (config.focus !== "missed" || missed.has(q.id)),
  );
}

function randomInt(max: number) {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function newId() {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
    : Date.now().toString(36) + randomInt(1e9).toString(36);
}

export function defaultTitle(config: ExamConfig) {
  if (config.title) return config.title;
  const base = rulesOf(config).scoring === "end" ? "Mock exam" : "Practice test";
  if (config.topics.length === 1) return `${base} · ${getTopic(config.topics[0])?.short ?? ""}`;
  const subs = subjectsOf(config);
  const subject = subs.length === 1 ? getSubject(subs[0])?.short : subs.length > 1 ? `${subs.length} subjects` : null;
  if (config.topics.length > 1) return `${base} · ${subject ? `${subject}, ` : ""}${config.topics.length} topics`;
  return subject ? `${base} · ${subject}` : base;
}

/** Take `count` questions, round-robin across subjects so each gets a fair share. */
function pickBalanced(pool: Question[], count: number): Question[] {
  const bySubject = new Map<string, Question[]>();
  for (const q of shuffle(pool)) {
    const key = subjectOf(q);
    bySubject.set(key, [...(bySubject.get(key) ?? []), q]);
  }
  const queues = [...bySubject.values()];
  const out: Question[] = [];
  while (out.length < count && queues.some((l) => l.length)) {
    for (const queue of queues) {
      const next = queue.shift();
      if (next && out.length < count) out.push(next);
    }
  }
  return out;
}

export function createSession(config: ExamConfig, history: History): ExamSession | null {
  const pool = buildPool(config, history);
  if (pool.length === 0) return null;
  const count = Math.max(1, Math.min(config.count, pool.length));
  const balanced = config.balance && !config.questionIds && subjectsOf(config).length !== 1;
  let picked: Question[];
  if (balanced) {
    picked = pickBalanced(pool, count);
    if (!config.shuffle) picked.sort((a, b) => a.id - b.id);
    else picked = shuffle(picked);
  } else {
    const ordered = config.shuffle ? shuffle(pool) : [...pool].sort((a, b) => a.id - b.id);
    picked = ordered.slice(0, count);
  }
  const startedAt = Date.now();
  const rules = rulesOf(config);
  const timed = rules.timed;
  return {
    id: newId(),
    title: defaultTitle(config),
    mode: rules.scoring === "instant" ? "practice" : "exam",
    questionIds: picked.map((q) => q.id),
    answers: {},
    flags: [],
    current: 0,
    startedAt,
    endsAt: timed ? startedAt + picked.length * config.secondsPerQuestion * 1000 : null,
    config,
  };
}

export function scoreSession(session: ExamSession, timedOut = false): Attempt {
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  for (const id of session.questionIds) {
    const q = getQuestion(id);
    if (!q) continue;
    const pick = session.answers[id];
    if (pick === undefined) unanswered++;
    else if (isCorrect(q, pick)) correct++;
    else wrong++;
  }
  const total = correct + wrong + unanswered;
  return {
    ...session,
    submittedAt: Date.now(),
    timedOut,
    correct,
    wrong,
    unanswered,
    total,
    percent: total ? Math.round((100 * correct) / total) : 0,
  };
}

export function topicBreakdown(attempt: ExamSession) {
  const rows = new Map<string, { correct: number; total: number }>();
  for (const id of attempt.questionIds) {
    const q = getQuestion(id);
    if (!q) continue;
    const row = rows.get(q.topic) ?? { correct: 0, total: 0 };
    row.total++;
    if (isCorrect(q, attempt.answers[id])) row.correct++;
    rows.set(q.topic, row);
  }
  return topics
    .filter((t) => rows.has(t.id))
    .map((t) => ({ topic: t, ...rows.get(t.id)! }));
}

/** 75 → "1:15", 3725 → "1:02:05". */
export function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** 754000 → "12 min 34 s". */
export function formatDuration(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h) return `${h} h ${m} min`;
  if (m) return s ? `${m} min ${s} s` : `${m} min`;
  return `${s} s`;
}
