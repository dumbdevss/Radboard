// Checks the question bank before a build. Run with: npm run validate
import { readdirSync, readFileSync } from "node:fs";

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), "utf8"));

const questions = load("questions");
const subjectIds = new Set(load("subjects").map((s) => s.id));
const topicList = load("topics");
const topicIds = new Set(topicList.map((t) => t.id));
const paperCodes = new Set(load("papers").map((p) => p.code));
const CONFIDENCE = new Set(["high", "medium", "low"]);

const errors = [];
const warnings = [];
const seen = new Set();

for (const t of topicList) {
  if (!subjectIds.has(t.subject)) errors.push(`topic "${t.id}": unknown subject "${t.subject}" (add it to subjects.json)`);
}

questions.forEach((q, index) => {
  const where = `question #${index + 1} (id ${q.id ?? "missing"})`;
  const fail = (msg) => errors.push(`${where}: ${msg}`);

  if (!Number.isInteger(q.id) || q.id < 1) fail("id must be a positive whole number");
  else if (seen.has(q.id)) fail("id is used more than once");
  else seen.add(q.id);

  if (!topicIds.has(q.topic)) fail(`unknown topic "${q.topic}" (add it to topics.json)`);
  if (typeof q.question !== "string" || !q.question.trim()) fail("question text is empty");

  const letters = Object.keys(q.options ?? {});
  if (letters.length < 2) fail("needs at least two options");
  for (const [letter, text] of Object.entries(q.options ?? {})) {
    if (typeof text !== "string" || !text.trim()) fail(`option ${letter} is empty`);
  }

  if (!Array.isArray(q.answer)) fail("answer must be a list of option letters, e.g. [\"B\"]");
  else {
    for (const a of q.answer) if (!letters.includes(a)) fail(`answer "${a}" is not one of the options`);
    if (q.answer.length === 0) warnings.push(`${where}: no correct answer, so it will never be served`);
  }

  if (typeof q.explanation !== "string" || !q.explanation.trim()) fail("explanation is empty");
  if (!CONFIDENCE.has(q.confidence)) fail(`confidence must be high, medium or low`);
  if (!Array.isArray(q.papers)) fail("papers must be a list of paper codes");
  else for (const p of q.papers) if (!paperCodes.has(p)) fail(`unknown paper code "${p}" (add it to papers.json)`);
});

// Detailed explanations: src/data/explanations/<subject>.json, keyed by question id.
const subjectOfTopic = new Map(topicList.map((t) => [t.id, t.subject]));
const byId = new Map(questions.map((q) => [String(q.id), q]));
const explanationDir = new URL("../src/data/explanations/", import.meta.url);
let detailed = 0;
for (const name of readdirSync(explanationDir).filter((f) => f.endsWith(".json"))) {
  const subject = name.replace(/\.json$/, "");
  const file = `src/data/explanations/${name}`;
  if (!subjectIds.has(subject)) errors.push(`${file}: "${subject}" is not a subject id`);
  const chunk = JSON.parse(readFileSync(new URL(name, explanationDir), "utf8"));
  for (const [id, d] of Object.entries(chunk)) {
    const fail = (msg) => errors.push(`${file} id ${id}: ${msg}`);
    const q = byId.get(id);
    if (!q) { fail("no question has this id"); continue; }
    if (subjectOfTopic.get(q.topic) !== subject) fail(`question belongs to "${subjectOfTopic.get(q.topic)}", not "${subject}"`);
    if (typeof d.why !== "string" || d.why.trim().length < 40) fail("`why` is missing or too short");
    for (const letter of Object.keys(q.options).filter((l) => !q.answer.includes(l))) {
      if (typeof d.options?.[letter] !== "string" || !d.options[letter].trim()) fail(`no reason given for option ${letter}`);
    }
    for (const letter of Object.keys(d.options ?? {})) if (!(letter in q.options)) fail(`option ${letter} does not exist`);
    if (!Array.isArray(d.references) || d.references.length < 1 || d.references.length > 4) fail("needs 1–4 references");
    else for (const r of d.references) if (typeof r?.source !== "string" || !r.source.trim()) fail("a reference has no source");
    if (d.flag !== undefined && (typeof d.flag !== "string" || !d.flag.trim())) fail("`flag` must be text when present");
    detailed++;
  }
}

for (const w of warnings) console.warn(`warning  ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error    ${e}`);
  console.error(`\n${errors.length} problem(s) in src/data/questions.json`);
  process.exit(1);
}
console.log(`Question bank OK: ${questions.length} questions (${detailed} with detailed explanations), next free id is ${Math.max(...seen) + 1}.`);
