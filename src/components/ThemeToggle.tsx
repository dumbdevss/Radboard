"use client";

import { Icon } from "@/components/Icon";
import { setTheme, useTheme } from "@/lib/theme";

/** Round button that switches between light and dark. Shows the theme you would switch to. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className={`grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-2 transition hover:text-ink ${className}`}
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} className="size-[18px]" />
    </button>
  );
}
