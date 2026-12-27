"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";

interface Option {
  id: string;
  label: string;
}

/** Hero search card: pick a subject or type a topic, then jump to the paper setup. */
export function PaperFinder({
  subjects,
  topics,
  popular,
}: {
  subjects: Option[];
  topics: (Option & { subject: string })[];
  popular: Option[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    const topic = q ? topics.find((t) => t.label.toLowerCase() === q) ?? topics.find((t) => t.label.toLowerCase().includes(q)) : undefined;
    const params = new URLSearchParams();
    if (topic) params.set("topic", topic.id);
    else if (subject) params.set("subject", subject);
    router.push(`/setup${params.size ? `?${params}` : ""}`);
  };

  return (
    <div className="rounded-[1.75rem] bg-white/50 p-2 shadow-[0_30px_60px_-30px_rgb(46_43_48/.25)] backdrop-blur dark:bg-white/5">
      <form onSubmit={submit} className="rounded-[1.4rem] bg-surface p-5 sm:p-7">
        <p className="text-lg font-medium tracking-tight">Find your practice paper</p>
        <div className="mt-4 flex flex-col gap-3 lg:flex-row">
          <label className="flex h-12 flex-1 items-center gap-3 rounded-full border border-line bg-surface-2/60 px-5 focus-within:border-ink/40">
            <Icon name="search" className="size-5 text-muted" />
            <input
              list="rb-topics"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topics: CT, mammography, contrast studies…"
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
              aria-label="Search topics"
            />
            <datalist id="rb-topics">
              {topics.map((t) => (
                <option key={t.id} value={t.label} />
              ))}
            </datalist>
          </label>
          <label className="relative flex h-12 items-center rounded-full border border-line bg-surface-2/60 pr-2 pl-5 lg:w-60">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-full w-full appearance-none bg-transparent pr-10 text-sm outline-none"
              aria-label="Subject"
            >
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2 grid size-8 place-items-center rounded-full bg-lime text-lime-ink">
              <Icon name="chevronDown" className="size-4" strokeWidth={2.25} />
            </span>
          </label>
          <button type="submit" className="btn-primary h-12 px-7 text-[15px]">
            Find paper
          </button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-medium">Popular topics:</span>
          {popular.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => router.push(`/setup?topic=${p.id}`)}
              className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink-2 transition hover:border-ink/30 hover:text-ink"
            >
              {p.label}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
