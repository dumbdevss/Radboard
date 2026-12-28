import { subjectOf, type Question } from "./bank";

/** A place to read more: a standard textbook and the chapter or topic within it. */
export interface Reference {
  source: string;
  section?: string;
}

/** The detailed explanation of one question. Stored per subject in src/data/explanations/<subject>.json. */
export interface Detail {
  /** Why the keyed answer is right: the principle, not just a restatement. */
  why: string;
  /** For every other option: why it is ruled out. (For a multi-answer item, keyed options explain why they also count.) */
  options: Record<string, string>;
  /** Two or three places to read more. */
  references: Reference[];
  /** Set when the writer thinks the printed key or the wording may be doubtful. */
  flag?: string;
}

type Chunk = Record<string, Detail>;

/**
 * Detailed explanations are much longer than the question bank itself, so each subject's file is
 * loaded on demand, the first time one of its explanations is shown. Add a subject here when its
 * file exists.
 */
const loaders: Record<string, () => Promise<{ default: Chunk }>> = {
  modalities: () => import("@/data/explanations/modalities.json") as Promise<{ default: Chunk }>,
  processes: () => import("@/data/explanations/processes.json") as Promise<{ default: Chunk }>,
  pathology: () => import("@/data/explanations/pathology.json") as Promise<{ default: Chunk }>,
  radiotherapy: () => import("@/data/explanations/radiotherapy.json") as Promise<{ default: Chunk }>,
  technique: () => import("@/data/explanations/technique.json") as Promise<{ default: Chunk }>,
};

const cache = new Map<string, Promise<Chunk>>();

/** Resolves to the subject's explanations (empty when it has none yet). Stable per subject, so it can be passed to use(). */
export function explanationsFor(q: Question): Promise<Chunk> {
  const subject = subjectOf(q);
  let promise = cache.get(subject);
  if (!promise) {
    const load = loaders[subject];
    promise = load
      ? load().then((m) => m.default, (error) => {
          console.error("Could not load explanations for", subject, error);
          cache.delete(subject);
          return {};
        })
      : Promise.resolve({});
    cache.set(subject, promise);
  }
  return promise;
}
