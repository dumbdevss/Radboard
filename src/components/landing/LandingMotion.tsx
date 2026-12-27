"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Small GSAP touches for the landing page, driven by data attributes so the
 * page itself stays a server component:
 *   data-hero      fades up on load, in order
 *   data-tile      lime icon tiles pop in after the headline
 *   data-reveal    fades up when scrolled into view (children stagger if data-reveal="stagger")
 *   data-count     counts up from 0 to its number when scrolled into view
 *   data-parallax  drifts slightly while scrolling past
 * Everything is skipped when the visitor prefers reduced motion.
 */
export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);

        gsap.from(q("[data-hero]"), { y: 28, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.09 });
        const tiles = q("[data-tile]");
        if (tiles.length) {
          gsap.from(tiles, { scale: 0.3, rotation: -25, autoAlpha: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.1, delay: 0.45 });
        }

        q("[data-reveal]").forEach((el) => {
          const targets = el.getAttribute("data-reveal") === "stagger" ? el.children : el;
          gsap.from(targets, {
            y: 36,
            autoAlpha: 0,
            duration: 0.85,
            ease: "power3.out",
            stagger: 0.08,
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
          });
        });

        q("[data-count]").forEach((el) => {
          const end = Number(el.getAttribute("data-count"));
          const counter = { v: 0 };
          gsap.to(counter, {
            v: end,
            duration: 1.6,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
            onUpdate: () => {
              el.textContent = Math.round(counter.v).toLocaleString("en-US");
            },
          });
        });

        q("[data-parallax]").forEach((el) => {
          gsap.to(el, {
            yPercent: -12,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
          });
        });
      });
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
