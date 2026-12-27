"use client";

import { ColorPanels, MeshGradient, SmokeRing } from "@paper-design/shaders-react";
import { useSyncExternalStore, type CSSProperties } from "react";
import { useTheme } from "@/lib/theme";

/**
 * WebGL backgrounds for the landing page, from Paper Shaders (Apache-2.0, paper.design).
 * Each one fills its `relative isolate` parent and sits behind the content. The parent keeps
 * its CSS background, so the page still looks right without WebGL. Shaders pause themselves
 * when off screen or when the tab is hidden, and stand still for visitors who prefer reduced motion.
 *
 *   sky   flowing pale-blue mesh gradient (hero)
 *   glass lime and sky glass panes turning slowly in 3D (exam-day panel, behind the heading)
 *   warm  warm-grey mesh gradient with fine film grain (practice modes, candidates)
 *   ring  lime smoke ring, like a CT gantry, behind the footer call to action
 */
export type Backdrop = "sky" | "glass" | "warm" | "ring";

function subscribe(query: string) {
  return (onChange: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  };
}
const calmQuery = "(prefers-reduced-motion: reduce)";
const subscribeCalm = subscribe(calmQuery);

function useMedia(query: string, sub: (cb: () => void) => () => void) {
  return useSyncExternalStore(
    sub,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

export function ShaderBackdrop({ variant, className = "", style }: { variant: Backdrop; className?: string; style?: CSSProperties }) {
  const dark = useTheme() === "dark";
  const calm = useMedia(calmQuery, subscribeCalm);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!mounted) return null;

  const motion = (speed: number) => (calm ? 0 : speed);
  // Background art needs no more than ~1 megapixel; keeps the GPU cost low on large screens.
  const perf = { minPixelRatio: 1, maxPixelCount: 1280 * 900 };

  let shader;
  if (variant === "sky") {
    shader = (
      <MeshGradient
        style={fill}
        {...perf}
        colors={dark ? ["#141519", "#1d2331", "#252b3a", "#18191d", "#2a2d1d"] : ["#c9d8f2", "#e9eff7", "#ffffff", "#b5c9ec", "#eef3c4"]}
        distortion={0.85}
        swirl={0.35}
        grainOverlay={dark ? 0.06 : 0.04}
        speed={motion(0.22)}
      />
    );
  } else if (variant === "glass") {
    shader = (
      <ColorPanels
        style={fill}
        {...perf}
        colorBack="#00000000"
        colors={dark ? ["#e7f05666", "#8fa6d966", "#ffffff22"] : ["#e7f056aa", "#b9cdf0", "#ffffffcc"]}
        density={3}
        angle1={0.15}
        angle2={0.15}
        length={1.1}
        edges
        blur={0.25}
        fadeIn={1}
        fadeOut={0.35}
        gradient={0.6}
        scale={1.2}
        speed={motion(0.4)}
      />
    );
  } else if (variant === "warm") {
    shader = (
      <MeshGradient
        style={fill}
        {...perf}
        colors={dark ? ["#1b1a1e", "#232226", "#2a2c1e", "#1e2230"] : ["#f4f2f0", "#ffffff", "#ebe9e3", "#f2f5c8", "#dde6f4"]}
        distortion={0.7}
        swirl={0.3}
        grainOverlay={0.1}
        speed={motion(0.18)}
      />
    );
  } else {
    shader = (
      <SmokeRing
        style={fill}
        {...perf}
        colorBack={dark ? "#1e1d21" : "#39373c"}
        colors={["#e7f056", "#9fb4e0"]}
        noiseScale={2.2}
        thickness={0.55}
        radius={0.32}
        innerShape={0.75}
        noiseIterations={8}
        speed={motion(0.3)}
      />
    );
  }

  return (
    <div aria-hidden className={`pointer-events-none absolute -z-10 animate-[fade-in_1.2s_ease-out_both] ${className}`} style={style}>
      {shader}
    </div>
  );
}
