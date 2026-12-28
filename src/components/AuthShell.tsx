import Image from "next/image";
import type { ReactNode } from "react";
import { Glyph, type GlyphName } from "@/components/Glyph";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { scorableQuestions, subjects } from "@/lib/bank";
import { site } from "@/lib/site";

const points: { icon: GlyphName; title: string; body: string }[] = [
  {
    icon: "shield",
    title: "One account, any device",
    body: "Sign in with your email and password wherever you study.",
  },
  {
    icon: "exam",
    title: `Unlock once for ${site.price.label}`,
    body: "Your paid access belongs to your account, so it follows you to every device.",
  },
  {
    icon: "chart",
    title: "Progress kept under your candidate number",
    body: "Every paper you sit, your scores and weak topics are saved in the browser you practise on.",
  },
];

/** Two-column frame for the sign-in and sign-up pages. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative isolate m-3 hidden flex-col overflow-hidden rounded-[2rem] bg-charcoal p-12 text-white lg:flex">
        <Logo tone="light" />
        <div className="my-auto max-w-md">
          <h2 className="text-5xl leading-[1.08] tracking-[-0.03em]">
            Your{" "}
            <span className="tile size-12 align-middle shadow-none" style={{ transform: "rotate(-6deg)" }}>
              <Glyph name="shield" className="size-[56%]" />
            </span>{" "}
            Board Exam Pass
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
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo />
          </div>
          <ThemeToggle />
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">{children}</div>
      </main>
    </div>
  );
}
