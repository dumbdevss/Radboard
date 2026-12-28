import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Glyph, type GlyphName } from "@/components/Glyph";
import { Icon } from "@/components/Icon";
import { Logo, LogoMark } from "@/components/Logo";
import { LandingMotion } from "@/components/landing/LandingMotion";
import { PaperFinder } from "@/components/landing/PaperFinder";
import { PracticePaths, type PathCard } from "@/components/landing/PracticePaths";
import { ShaderBackdrop } from "@/components/landing/ShaderBackdrop";
import { ThemeToggle } from "@/components/ThemeToggle";
import { countBySubject, countByTopic, papers, scorableQuestions, subjects, topics } from "@/lib/bank";
import { site } from "@/lib/site";

const subjectGlyph: Record<string, GlyphName> = {
  modalities: "xray",
  processes: "film",
  pathology: "lungs",
  radiotherapy: "radioactive",
  technique: "skeleton",
};

const pathImages: Record<string, string[]> = {
  modalities: ["/images/ct-scanner.jpg", "/images/mammography.jpg", "/images/reviewing-scans.jpg"],
  processes: ["/images/workstation.jpg", "/images/team-review.jpg"],
  pathology: ["/images/chest-xray.jpg", "/images/xray-lecture.jpg"],
  radiotherapy: ["/images/linac.jpg", "/images/team-review.jpg"],
  technique: ["/images/pelvis-xray.jpg", "/images/xray-lecture.jpg"],
};

const faqs = [
  {
    q: "How much does it cost?",
    a: `${site.price.label}, paid once through Bachs by card or bank transfer. It unlocks every subject, mode and question on your account, on any device you sign in from. There's no subscription.`,
  },
  {
    q: "Do I need an account?",
    a: "Yes, a free one: just your name, email and a password. It gives you a candidate number and keeps your paid access, so you can sign in from any phone or laptop.",
  },
  {
    q: "Where is my progress saved?",
    a: "Your scores and history are saved in the browser you practise on, under your candidate number. Your account and paid access are stored securely on our servers. If you clear your site data or switch device, sign in again: access stays, but past scores from the other browser don't come with you yet.",
  },
  {
    q: "Where do the questions and answers come from?",
    a: "From recent RRBN second professional past papers shared by students. Each answer was checked against standard textbooks and comes with an explanation. Ambiguous questions are marked so you know to check with your lecturer.",
  },
  {
    q: "Will more questions be added?",
    a: "Yes. The bank grows as more past papers are compiled, and new questions show up in your next paper automatically.",
  },
  {
    q: "Is this the official exam?",
    a: "No. This is an independent study tool and is not affiliated with any examination or regulatory body.",
  },
];

function SectionHeading({ title, sub }: { title: ReactNode; sub: string }) {
  return (
    <div data-reveal className="mx-auto max-w-3xl text-center">
      <h2 className="text-4xl leading-[1.08] sm:text-5xl lg:text-[56px]">{title}</h2>
      <p className="mt-4 text-[17px] text-ink-2">{sub}</p>
    </div>
  );
}

function Tile({ icon, rotate = 0 }: { icon: GlyphName; rotate?: number }) {
  return (
    <span data-tile className="tile size-10 sm:size-13 lg:size-14" style={{ transform: `rotate(${rotate}deg)` }}>
      <Glyph name={icon} className="size-[58%]" />
    </span>
  );
}

export default function LandingPage() {
  const total = scorableQuestions.length;
  const bySubject = countBySubject();
  const byTopic = countByTopic();
  const topicCount = topics.filter((t) => byTopic[t.id] > 0).length;

  const cards: PathCard[] = subjects.flatMap((s) => {
    const list = topics.filter((t) => t.subject === s.id && byTopic[t.id] > 0).sort((a, b) => byTopic[b.id] - byTopic[a.id]);
    return list.map((t, i) => ({
      id: t.id,
      title: t.short,
      subject: s.id,
      subjectLabel: s.short,
      image: pathImages[s.id][i % pathImages[s.id].length],
      count: byTopic[t.id],
      level: i === 0 ? "High-yield" : i < 3 ? "Core" : "Mixed",
      href: `/setup?topic=${t.id}`,
      featured: i === 0,
    }));
  });

  const popular = [...topics]
    .filter((t) => byTopic[t.id] > 0)
    .sort((a, b) => byTopic[b.id] - byTopic[a.id])
    .slice(0, 5)
    .map((t) => ({ id: t.id, label: t.short }));

  const personas = [
    { image: "/images/hero-student.jpg", title: "Final-year students", meta: ["Second professional", "All 5 subjects"], chip: `${total.toLocaleString("en-US")} questions` },
    { image: "/images/portrait-scrubs.jpg", title: "Resit candidates", meta: ["Retry what you missed", "Weak-topic drills"], chip: "Retry mistakes" },
    { image: "/images/student-stethoscope.jpg", title: "Pre-registration", meta: ["Foreign-trained", "NIR-style papers"], chip: "Timed mocks" },
    { image: "/images/portrait-labcoat.jpg", title: "Tutors & lecturers", meta: ["Set a topic", "Share the link"], chip: `${topicCount} topics` },
  ];

  const modes = [
    {
      title: "Study Mode",
      body: "For learning a topic properly, one question at a time.",
      big: "Untimed",
      small: "Answers as you go",
      points: ["Instant answer after each question", "Explanation and textbook reference", "Pick any subject or topic", "Retry the ones you missed"],
      cta: "Start studying",
      href: "/sign-up?next=/setup",
    },
    {
      title: "Mock Exam",
      body: "The real CBT experience, against the clock.",
      big: "50 Qs",
      small: "60 seconds per question",
      points: ["Countdown timer and navigator", "Flag for review, jump around", "Score and topic breakdown", "Full answer review at the end", "Keyboard shortcuts"],
      cta: "Sit a mock exam",
      href: "/sign-up",
      featured: true,
    },
    {
      title: "Custom Paper",
      body: "Build exactly the paper you need tonight.",
      big: "Your rules",
      small: "10 to all questions",
      points: ["Set marking and explanation rules", "Mix subjects evenly or by size", "Only unseen or only missed", "Smart coach suggestions"],
      cta: "Build a paper",
      href: "/sign-up?next=/setup",
    },
  ];

  return (
    <LandingMotion>
      <main id="top" className="overflow-x-clip">
        {/* Hero */}
        <section className="p-2.5 sm:p-4">
          <div className="sky relative isolate overflow-hidden rounded-[1.75rem] px-5 pt-5 pb-10 sm:rounded-[2.25rem] sm:px-8 sm:pb-14">
            <ShaderBackdrop variant="sky" className="inset-0" />
            <header className="relative z-20 mx-auto flex max-w-[960px] items-center gap-6 rounded-2xl bg-white/70 py-2 pr-2 pl-3 shadow-[0_8px_24px_-16px_rgb(46_43_48/.35)] backdrop-blur-md dark:bg-white/5">
              <Logo />
              <nav className="hidden items-center gap-7 text-sm text-ink-2 md:flex">
                <a href="#papers" className="hover:text-ink">Papers</a>
                <a href="#subjects" className="hover:text-ink">Subjects</a>
                <a href="#modes" className="hover:text-ink">How it works</a>
                <a href="#faq" className="hover:text-ink">FAQ</a>
              </nav>
              <ThemeToggle className="ml-auto" />
              <Link href="/sign-in" className="-ml-2 hidden rounded-full px-4 py-2 text-sm font-medium text-ink-2 hover:text-ink sm:inline-flex">
                Sign in
              </Link>
              <Link href="/sign-up" className="btn-primary -ml-3">
                <Icon name="user" className="size-4" /> Get started
              </Link>
            </header>

            <div className="mx-auto max-w-5xl pt-20 text-center sm:pt-28">
              <p data-hero className="inline-block rounded-lg bg-white/80 px-3 py-1.5 text-sm text-ink-2 shadow-sm dark:bg-white/10">
                {total.toLocaleString("en-US")} past questions from {papers.length} paper sources
              </p>
              <h1 data-hero className="mx-auto mt-6 text-[40px] leading-[1.06] tracking-[-0.035em] sm:text-6xl lg:text-[72px]">
                Practise Past Questions to{" "}
                <span className="whitespace-nowrap">
                  Pass
                  <span className="mx-2 inline-flex -space-x-2 align-middle sm:mx-3">
                    <Tile icon="xray" rotate={-8} />
                    <Tile icon="radioactive" rotate={4} />
                    <Tile icon="lungs" rotate={10} />
                  </span>
                </span>{" "}
                Your Board Exam!
              </h1>
              <p data-hero className="mx-auto mt-6 max-w-2xl text-[17px] text-ink-2">
                A computer-based test that feels like exam day: timed papers, instant scores and an explanation for every answer.
              </p>
              <div data-hero className="mt-8">
                <Link href="/sign-up" className="btn-primary px-7 py-3.5 text-[15px]">
                  Start Practising
                </Link>
              </div>
            </div>

            <div data-hero className="mx-auto mt-16 max-w-[1180px] sm:mt-20">
              <PaperFinder
                subjects={subjects.map((s) => ({ id: s.id, label: s.short }))}
                topics={topics.filter((t) => byTopic[t.id] > 0).map((t) => ({ id: t.id, label: t.short, subject: t.subject }))}
                popular={popular}
              />
            </div>
          </div>
        </section>

        {/* Practice paths */}
        <section id="papers" className="relative isolate mx-auto max-w-[1240px] scroll-mt-6 px-5 py-24 sm:px-8 sm:py-32">
          <SectionHeading
            title={<>Practice Papers Built from<br className="hidden sm:block" /> Real Exams</>}
            sub="Topic papers drawn from recent RRBN past questions, ordered by how often they come up."
          />
          <div data-reveal className="mt-12">
            <PracticePaths cards={cards} filters={subjects.map((s) => ({ id: s.id, label: s.short }))} />
          </div>
        </section>

        {/* Designed for exam day + stats */}
        <section className="p-2.5 sm:p-4">
          <div className="sky relative isolate overflow-hidden rounded-[1.75rem] px-5 py-20 sm:rounded-[2.25rem] sm:px-8 sm:py-28">
            <ShaderBackdrop
              variant="glass"
              className="inset-x-0 top-0 h-[760px]"
              style={{ maskImage: "linear-gradient(#000 55%, transparent)" }}
            />
            <SectionHeading
              title={<>Designed for<br />Exam Day</>}
              sub={`${site.name} turns scattered past papers into one clean CBT. Sit timed mocks on the same kind of screen you will meet on the day, then learn from every mistake with explanations that point you back to the textbook.`}
            />
            <div data-reveal className="mx-auto mt-14 max-w-[1000px] rounded-2xl bg-surface p-2 shadow-[0_30px_60px_-30px_rgb(46_43_48/.35)]">
              <div className="flex gap-1.5 px-2 pt-1 pb-3">
                <span className="size-2.5 rounded-full bg-[#ef5f57]" />
                <span className="size-2.5 rounded-full bg-[#f6bd2f]" />
                <span className="size-2.5 rounded-full bg-[#33c748]" />
              </div>
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl">
                <Image data-parallax src="/images/demo-laptop.jpg" alt="A student practising on a laptop" fill sizes="(min-width: 1024px) 1000px, 95vw" className="scale-110 object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#1d1c1f]/25" />
                <Link
                  href="/sign-up"
                  className="absolute top-1/2 left-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-full bg-lime py-2 pr-5 pl-2 text-[15px] font-medium whitespace-nowrap text-lime-ink shadow-lg transition-[scale] hover:scale-105"
                >
                  <span className="grid size-8 place-items-center rounded-full bg-[#2e2b30] text-lime">
                    <Icon name="play" className="size-3.5" />
                  </span>
                  Try the exam screen
                </Link>
              </div>
            </div>

            <dl data-reveal="stagger" className="mx-auto mt-6 grid max-w-[1000px] gap-4 sm:grid-cols-3">
              {[
                { v: total, suffix: "+", label: "Past questions", body: "Every one answered, explained and referenced to a standard textbook.", dark: true },
                { v: papers.length, suffix: "", label: "Paper sources", body: "Recent sittings from universities across Nigeria, 2021 to 2025." },
                { v: topicCount, suffix: "", label: "Topics to drill", body: "Across all five subjects of the second professional exam." },
              ].map((s) => (
                <div key={s.label} className={`flex min-h-52 flex-col rounded-2xl p-5 ${s.dark ? "bg-charcoal text-white" : "bg-surface"}`}>
                  <dt className={`text-sm ${s.dark ? "text-white/80" : "text-ink-2"}`}>{s.label}</dt>
                  <dd className="mt-2 text-6xl font-medium tracking-[-0.04em] tabular-nums">
                    <span data-count={s.v}>{s.v.toLocaleString("en-US")}</span>
                    {s.suffix}
                  </dd>
                  <p className={`mt-auto pt-6 text-sm ${s.dark ? "text-white/75" : "text-muted"}`}>{s.body}</p>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Subjects */}
        <section id="subjects" className="relative isolate mx-auto max-w-[1240px] scroll-mt-6 px-5 py-24 sm:px-8 sm:py-32">
          <div aria-hidden className="deco glow-sky right-[-6%] bottom-[18%] size-[560px]" />
          <div aria-hidden className="deco glow-sky bottom-[10%] left-[-10%] size-[420px] opacity-60" />
          <SectionHeading title="Find the Right Subject for You" sub="Practise one paper of the professional exam at a time, or mix them all." />
          <div data-reveal="stagger" className="mx-auto mt-14 grid max-w-[1200px] gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((s) => (
              <Link
                key={s.id}
                href={`/setup?subject=${s.id}`}
                className="group flex min-h-64 flex-col rounded-2xl border border-line bg-surface-2 p-6 transition-colors duration-300 hover:border-charcoal hover:bg-charcoal"
              >
                <span className="relative size-12">
                  <span className="tile absolute inset-0 shadow-none transition-opacity group-hover:opacity-0">
                    <Glyph name={subjectGlyph[s.id]} className="size-7" />
                  </span>
                  <span className="absolute inset-0 grid place-items-center rounded-xl bg-white text-[#2e2b30] opacity-0 transition-opacity group-hover:opacity-100">
                    <Icon name="arrowUpRight" className="size-5" />
                  </span>
                </span>
                <h3 className="mt-auto pt-10 text-2xl transition-colors group-hover:text-white">{s.short}</h3>
                <p className="mt-2 text-[15px] text-ink-2 transition-colors group-hover:text-white/80">
                  {s.blurb} <span className="whitespace-nowrap">{bySubject[s.id]} questions.</span>
                </p>
              </Link>
            ))}
            <Link href="/sign-up" className="group flex min-h-64 flex-col rounded-2xl bg-charcoal p-6 text-white shadow-[0_30px_60px_-30px_rgb(46_43_48/.6)]">
              <span className="grid size-12 place-items-center rounded-xl bg-white text-[#2e2b30] transition-colors group-hover:bg-lime">
                <Icon name="arrowUpRight" className="size-5" />
              </span>
              <h3 className="mt-auto pt-10 text-2xl">Full Mixed Mock</h3>
              <p className="mt-2 text-[15px] text-white/80">100 questions from every subject in 100 minutes, the closest thing to the real sitting.</p>
            </Link>
          </div>
          <div data-reveal className="mt-10 text-center">
            <Link href="/sign-up?next=/setup" className="btn-primary px-7 py-3">
              Build a custom paper
            </Link>
          </div>
        </section>

        {/* Personas */}
        <section className="relative isolate py-8 sm:py-12">
          <div className="warm-panel absolute inset-x-2.5 top-[42%] bottom-0 -z-10 overflow-hidden rounded-[1.75rem] sm:inset-x-4 sm:rounded-[2.25rem]">
            <ShaderBackdrop variant="warm" className="inset-0" />
          </div>
          <div className="px-5 sm:px-8">
            <SectionHeading title="Made for Every Candidate" sub="Whether it is your first sitting or your second try, practise the way you need to." />
          </div>
          <div data-reveal="stagger" className="mx-auto mt-14 flex max-w-[1500px] snap-x gap-5 overflow-x-auto px-5 pb-12 [scrollbar-width:none] sm:px-8 sm:pb-16">
            {personas.map((p) => (
              <div key={p.title} className="relative aspect-[4/5] w-[78%] shrink-0 snap-center overflow-hidden rounded-2xl bg-[#dfe0e5] sm:w-[44%] lg:w-[31%]">
                <Image src={p.image} alt="" fill sizes="(min-width: 1024px) 460px, 80vw" className="object-cover object-top" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2e2b30]/85 via-[#2e2b30]/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <p className="flex items-center gap-2 text-2xl">
                    {p.title}
                    <span className="grid size-5 place-items-center rounded-full bg-[#3b82f6]">
                      <Icon name="check" className="size-3" strokeWidth={3} />
                    </span>
                  </p>
                  <p className="mt-2 flex items-center gap-3 text-[15px] text-white/85">
                    {p.meta[0]} <span className="h-4 w-px bg-white/40" /> {p.meta[1]}
                  </p>
                  <span className="mt-4 inline-block rounded-full bg-lime px-3 py-1 text-sm font-medium text-lime-ink">{p.chip}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Modes */}
        <section id="modes" className="scroll-mt-6 p-2.5 sm:p-4">
          <div className="warm-panel relative isolate overflow-hidden rounded-[1.75rem] px-5 py-20 sm:rounded-[2.25rem] sm:px-8 sm:py-28">
          <ShaderBackdrop variant="warm" className="inset-0" />
          <SectionHeading title="Choose How You Practise" sub={`One payment of ${site.price.label} unlocks every mode, subject and topic.`} />
          <div data-reveal="stagger" className="mx-auto mt-16 grid max-w-[1200px] items-end gap-4 lg:grid-cols-3">
            {modes.map((m) => (
              <div key={m.title} className={m.featured ? "rounded-2xl bg-lime p-[3px] pt-0" : ""}>
                {m.featured && <p className="py-2.5 text-center text-sm font-medium text-lime-ink">Most popular</p>}
                <div
                  className={`flex min-h-[540px] flex-col rounded-2xl p-7 ${
                    m.featured ? "bg-charcoal text-white shadow-[0_40px_80px_-40px_rgb(46_43_48/.7)]" : "border border-line bg-surface shadow-[0_24px_48px_-36px_rgb(46_43_48/.35)]"
                  }`}
                >
                  <h3 className="text-center text-2xl">{m.title}</h3>
                  <p className={`mt-5 text-[15px] ${m.featured ? "text-white/80" : "text-ink-2"}`}>{m.body}</p>
                  <p className="mt-5 text-5xl font-medium tracking-[-0.04em]">{m.big}</p>
                  <p className={`mt-1 text-sm ${m.featured ? "text-white/75" : "text-ink-2"}`}>{m.small}</p>
                  <ul className={`mt-6 space-y-3.5 border-t pt-6 text-[15px] ${m.featured ? "border-white/15" : "border-line-strong"}`}>
                    {m.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-3">
                        <span
                          className={`grid size-5 shrink-0 place-items-center rounded-full ${m.featured ? "bg-white text-[#2e2b30]" : "bg-ink text-canvas"}`}
                        >
                          <Icon name="check" className="size-3" strokeWidth={3} />
                        </span>
                        {pt}
                      </li>
                    ))}
                  </ul>
                  <Link href={m.href} className={`mt-auto ${m.featured ? "btn-lime" : "btn-primary"} w-full py-3.5 text-[15px]`}>
                    {m.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="relative isolate mx-auto grid max-w-[1240px] scroll-mt-6 gap-12 px-5 pb-24 sm:px-8 sm:pb-32 lg:grid-cols-[1fr_1.4fr]">
          <div aria-hidden className="deco glow-sky top-0 -left-32 size-[440px] opacity-70" />
          <div data-reveal className="lg:sticky lg:top-10 lg:self-start">
            <h2 className="text-4xl leading-[1.08] sm:text-5xl">Questions, Answered</h2>
            <p className="mt-4 text-[17px] text-ink-2">Everything you need to know before your first paper.</p>
          </div>
          <div data-reveal="stagger" className="space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-line bg-surface-2 px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium tracking-tight">
                  {f.q}
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime text-lime-ink transition group-open:rotate-45">
                    <Icon name="plus" className="size-4" strokeWidth={2.25} />
                  </span>
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA + footer */}
        <footer className="p-2.5 sm:p-4">
          <div className="footer-panel relative isolate overflow-hidden rounded-[1.75rem] px-5 pt-20 text-white sm:rounded-[2.25rem] sm:px-8 sm:pt-28">
            {/* Background: a lime smoke-ring shader behind the call to action and a large wordmark at the foot */}
            <ShaderBackdrop
              variant="ring"
              className="top-0 left-1/2 h-[620px] w-[min(1100px,160%)] -translate-x-1/2 opacity-60"
              style={{ maskImage: "radial-gradient(ellipse 50% 50% at 50% 50%, #000 40%, transparent 100%)" }}
            />

            <div data-reveal className="relative mx-auto max-w-3xl text-center">
              <h2 className="text-4xl leading-[1.12] sm:text-5xl lg:text-[60px]">
                Take the Next{" "}
                <span className="tile size-12 align-middle shadow-none sm:size-16" style={{ transform: "rotate(-6deg)" }}>
                  <Glyph name="trophy" className="size-[56%]" />
                </span>{" "}
                Step Toward Your Licence
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-[17px] text-white/70">
                {total.toLocaleString("en-US")} real past questions, explained. Your first paper takes less than a minute to start.
              </p>
              <Link href="/sign-up" className="btn-lime mt-9 px-7 py-3.5 text-[15px] shadow-[0_18px_40px_-12px_rgb(231_240_86/.45)]">
                Start Practising
              </Link>
            </div>

            <div className="relative mx-auto mt-20 grid max-w-[1200px] gap-10 border-t border-white/10 pt-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
              <div className="flex flex-col gap-6">
                <LogoMark className="size-14" />
                <p className="max-w-xs text-sm leading-relaxed text-white/65">
                  Computer-based practice for the radiography professional exam, built from real past papers.
                </p>
                <a
                  href="#top"
                  className="mt-auto inline-flex w-fit items-center gap-2 rounded-full border border-white/15 py-1.5 pr-4 pl-1.5 text-sm text-white/80 transition hover:border-white/30 hover:text-white"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-white/10">
                    <Icon name="arrowUpRight" className="size-3.5 -rotate-45" />
                  </span>
                  Back to top
                </a>
              </div>
              <div>
                <p className="text-lg font-medium">Subjects</p>
                <ul className="mt-5 space-y-3.5 text-[15px] text-white/70">
                  {subjects.map((s) => (
                    <li key={s.id}>
                      <Link href={`/setup?subject=${s.id}`} className="transition hover:text-white">{s.short}</Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-lg font-medium">Practise</p>
                <ul className="mt-5 space-y-3.5 text-[15px] text-white/70">
                  <li><Link href="/dashboard" className="transition hover:text-white">Dashboard</Link></li>
                  <li><Link href="/setup" className="transition hover:text-white">Build a paper</Link></li>
                  <li><a href="#papers" className="transition hover:text-white">Topic papers</a></li>
                  <li><a href="#modes" className="transition hover:text-white">Practice modes</a></li>
                </ul>
              </div>
              <div>
                <p className="text-lg font-medium">Help</p>
                <ul className="mt-5 space-y-3.5 text-[15px] text-white/70">
                  <li><a href="#faq" className="transition hover:text-white">FAQs</a></li>
                  <li><Link href="/sign-up" className="transition hover:text-white">Create an account</Link></li>
                  <li><a href="#subjects" className="transition hover:text-white">All subjects</a></li>
                </ul>
              </div>
            </div>

            <div className="relative mx-auto mt-16 flex max-w-[1200px] flex-col gap-3 border-t border-white/10 pt-6 text-sm text-white/55 sm:flex-row sm:justify-between">
              <p>© 2026 {site.name}. Not affiliated with any examination or regulatory body.</p>
              <p>Photos from Unsplash · Icons by Phosphor and Health Icons</p>
            </div>

            <p
              aria-hidden
              className="footer-wordmark pointer-events-none relative mt-6 -mb-[0.2em] text-center text-[20vw] leading-[0.8] font-medium tracking-[-0.06em] whitespace-nowrap select-none xl:text-[280px]"
            >
              {site.name}
            </p>
          </div>
        </footer>
      </main>
    </LandingMotion>
  );
}
