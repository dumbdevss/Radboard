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

export interface Paper {
  code: string;
  name: string;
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
export const paperName = (code: string) => paperMap.get(code)?.name ?? code;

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
