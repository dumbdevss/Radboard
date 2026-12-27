import Link from "next/link";
import { site } from "@/lib/site";

/** Collimator crosshair on a lime tile. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#e7f056" />
      <circle cx="16" cy="16" r="7" fill="none" stroke="#2e2b30" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="2.4" fill="#2e2b30" />
      <path d="M16 5v5M16 22v5M5 16h5M22 16h5" stroke="#2e2b30" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", tone = "default" }: { href?: string; tone?: "default" | "light" }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2.5 font-medium tracking-tight ${tone === "light" ? "text-white" : "text-ink"}`}
    >
      <LogoMark className="size-8" />
      <span className="text-[19px]">{site.name}</span>
    </Link>
  );
}
