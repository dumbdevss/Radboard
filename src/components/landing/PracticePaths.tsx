"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";

export interface PathCard {
  id: string;
  title: string;
  subject: string;
  subjectLabel: string;
  image: string;
  count: number;
  level: "High-yield" | "Core" | "Mixed";
  href: string;
  featured?: boolean;
}

const levelDot = { "High-yield": "bg-bad", Core: "bg-flag", Mixed: "bg-ok" } as const;

/** "Recommended paths" row: filter pills over a sideways-scrolling row of image cards. */
export function PracticePaths({ cards, filters }: { cards: PathCard[]; filters: { id: string; label: string }[] }) {
  const [filter, setFilter] = useState("for-you");
  const shown = filter === "for-you" ? cards.filter((c) => c.featured) : cards.filter((c) => c.subject === filter);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {[{ id: "for-you", label: "For You" }, ...filters].map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition ${
              filter === f.id ? "bg-brand text-brand-ink" : "bg-surface-2 text-ink-2 hover:bg-line"
            }`}
          >
            {f.label}
          </button>
        ))}
        <Link href="/setup" className="flex shrink-0 items-center gap-1.5 px-4 text-sm font-medium text-ink-2 hover:text-ink">
          Custom <Icon name="plus" className="size-4" />
        </Link>
      </div>

      <div className="-mx-5 mt-8 flex snap-x gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:px-8">
        {shown.map((c) => (
          <Link
            key={c.id}
            href={c.href}
            className="group relative aspect-[4/4.6] w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl sm:w-[46%] lg:w-[31.5%]"
          >
            <Image src={c.image} alt="" fill sizes="(min-width: 1024px) 420px, 80vw" className="object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c1f]/90 via-[#1d1c1f]/25 to-transparent" />
            <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium text-[#2e2b30] backdrop-blur">
              <span className={`size-2 rounded-full ${levelDot[c.level]}`} />
              {c.level}
            </span>
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <span className="rounded-full bg-lime px-3 py-1 text-sm font-medium text-lime-ink">{c.subjectLabel}</span>
              <h3 className="mt-3 text-2xl leading-tight">{c.title}</h3>
              <p className="mt-2 flex items-center gap-2 text-sm text-white/80">
                <Icon name="list" className="size-4" /> {c.count} questions
                <span className="size-1 rounded-full bg-white/50" />
                <Icon name="clock" className="size-4" /> ~{Math.max(5, Math.min(c.count, 50))} min paper
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
