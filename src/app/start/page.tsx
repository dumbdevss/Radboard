import Image from "next/image";
import type { Metadata } from "next";
import { Suspense } from "react";
import { GuestStart } from "@/components/GuestStart";
import { Glyph, type GlyphName } from "@/components/Glyph";
import { Logo } from "@/components/Logo";
import { safeNext } from "@/lib/guest";
import { scorableQuestions, subjects } from "@/lib/bank";
import { getGuest } from "@/lib/session";

export const metadata: Metadata = { title: "Start a guest session" };

const points: { icon: GlyphName; title: string; body: string }[] = [
  {
    icon: "shield",
    title: "One cookie, no password",
    body: "Your candidate number lives in a cookie in this browser. Keep the cookie and you stay signed in.",
  },
  {
    icon: "chart",
    title: "Progress saved on your device",
    body: "Every paper you sit, your scores and your weak topics are kept in this browser.",
  },
  {
    icon: "retry",
    title: "Start fresh any time",
    body: "End the session from the account menu to erase everything and begin again.",
  },
];

async function StartPanel({ searchParams }: { searchParams: PageProps<"/start">["searchParams"] }) {
  const [guest, params] = await Promise.all([getGuest(), searchParams]);
  return <GuestStart guest={guest} next={safeNext(params.next)} />;
}

export default function StartPage({ searchParams }: PageProps<"/start">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative isolate m-3 hidden flex-col overflow-hidden rounded-[2rem] bg-charcoal p-12 text-white lg:flex">
        <Logo tone="light" />
        <div className="my-auto max-w-md">
          <h2 className="text-5xl leading-[1.08] tracking-[-0.03em]">
            Your Browser Is Your{" "}
            <span className="tile size-12 align-middle shadow-none" style={{ transform: "rotate(-6deg)" }}>
              <Glyph name="shield" className="size-[56%]" />
            </span>{" "}
            Exam Pass
          </h2>
          <ul className="mt-10 space-y-3">
            {points.map((p) => (
              <li key={p.title} className="flex gap-4 rounded-2xl bg-white/5 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime text-lime-ink">
                  <Glyph name={p.icon} className="size-6" />
                </span>
                <div>
                  <p className="font-medium">{p.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-white/70">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative h-40 overflow-hidden rounded-2xl">
          <Image src="/images/student-reading.jpg" alt="" fill sizes="40vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c1f]/80 to-transparent" />
          <p className="absolute bottom-4 left-4 rounded-full bg-lime px-3 py-1 text-sm font-medium text-lime-ink">
            {scorableQuestions.length.toLocaleString("en-US")} questions · {subjects.length} subjects
          </p>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <Suspense fallback={<div className="h-[560px] animate-pulse rounded-2xl bg-line/40" />}>
            <StartPanel searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
