import questionsJson from "@/data/questions.json";
import subjectsJson from "@/data/subjects.json";
import topicsJson from "@/data/topics.json";
import papersJson from "@/data/papers.json";

export type Confidence = "high" | "medium" | "low";

export interface Question {
  /** Stable, unique number. Never reuse or renumber: saved progress refers to it. */
  id: number;
  /** A topic id from topics.json. */
  topic: string;
  question: string;
  /** Option letter → option text, in display order. */
  options: Record<string, string>;
  /** Letters accepted as correct. Several means any of them scores. Empty means the item is flawed and is never served. */
  answer: string[];
  explanation: string;
  reference?: string;
  /** Paper codes from papers.json. */
  papers: string[];
  confidence: Confidence;
  note?: string;
}

/** An exam paper of the professional exam, e.g. Radiographic Imaging Modalities. */
export interface Subject {
  id: string;
  name: string;
  short: string;
  image: string;
  blurb: string;
}

export interface Topic {
  id: string;
  name: string;
  short: string;
  /** A subject id from subjects.json. */
  subject: string;
}

/** One past exam sitting that questions were collected from. */
export interface Paper {
  code: string;
  /** Original label, kept for reference. */
  name: string;
  /** Host school's usual short name, e.g. UNIOSUN. Missing when the source didn't record it. */
  school?: string;
  place?: string;
  month?: string;
  year?: number;
  /** "Resit", "First Professional", "Pre-registration (foreign-trained)". Missing for a main sitting. */
  sitting?: string;
  /** Paper type within a sitting, e.g. "Paper A". */
  paper?: string;
}

export const questions = questionsJson as Question[];
export const subjects = subjectsJson as Subject[];
export const topics = topicsJson as Topic[];
export const papers = papersJson as Paper[];

const questionById = new Map(questions.map((q) => [q.id, q]));
const subjectMap = new Map(subjects.map((s) => [s.id, s]));
const topicMap = new Map(topics.map((t) => [t.id, t]));
const paperMap = new Map(papers.map((p) => [p.code, p]));

export const getQuestion = (id: number) => questionById.get(id);
export const getSubject = (id: string) => subjectMap.get(id);
export const getTopic = (id: string) => topicMap.get(id);
/** The subject a question belongs to, through its topic. */
export const subjectOf = (q: Question) => topicMap.get(q.topic)?.subject ?? "";
export const topicsOf = (subjectId: string) => topics.filter((t) => t.subject === subjectId);
export const paperName = (code: string) => (paperMap.has(code) ? paperLabel(paperMap.get(code)!) : code);

function examKind(p: Paper) {
  if (!p.sitting) return "board exam";
  if (p.sitting === "Resit") return "board exam (resit)";
  if (p.sitting.startsWith("Pre-registration")) return `pre-registration exam${p.sitting.includes("(") ? " " + p.sitting.slice(p.sitting.indexOf("(")) : ""}`;
  return `${p.sitting.toLowerCase()} exam`;
}

/**
 * Plain-language label for where a question appeared, e.g. "July 2025 UNIOSUN board exam · Paper A".
 * Says so when the source didn't record the school or year, rather than guessing.
 */
export function paperLabel(p: Paper): string {
  const when = [p.month, p.year].filter(Boolean).join(" ");
  const paper = p.paper ? ` · ${p.paper}` : "";
  if (p.school && when) return `${when} ${p.school} ${examKind(p)}${paper}`;
  if (when) return `${when} ${examKind(p)}${paper} (school not recorded)`;
  return `Past board exam${paper} (school and year not recorded)`;
}

/** The papers a question appeared in, most recent first; papers without a date go last. */
export function appearancesOf(q: Question): Paper[] {
  const monthIndex = (m?: string) => (m ? new Date(`${m} 1, 2000`).getMonth() : -1);
  return q.papers
    .map((code) => paperMap.get(code))
    .filter((p): p is Paper => !!p)
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || monthIndex(b.month) - monthIndex(a.month) || (a.school ? 0 : 1) - (b.school ? 0 : 1));
}

/** A question can be scored only if at least one option is marked correct. */
export const isScorable = (q: Question) => q.answer.length > 0;

export const isCorrect = (q: Question, pick: string | undefined) =>
  pick !== undefined && q.answer.includes(pick);

export const scorableQuestions = questions.filter(isScorable);

export function countByTopic(list: Question[] = scorableQuestions) {
  const counts: Record<string, number> = {};
  for (const t of topics) counts[t.id] = 0;
  for (const q of list) counts[q.topic] = (counts[q.topic] ?? 0) + 1;
  return counts;
}

export function countBySubject(list: Question[] = scorableQuestions) {
  const counts: Record<string, number> = {};
  for (const s of subjects) counts[s.id] = 0;
  for (const q of list) {
    const s = subjectOf(q);
    counts[s] = (counts[s] ?? 0) + 1;
  }
  return counts;
}
