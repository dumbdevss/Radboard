"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EndSessionButton } from "@/components/EndSessionButton";
import { useGuest } from "@/components/GuestProvider";
import { Icon, type IconName } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import subjects from "@/data/subjects.json";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home" },
  { href: "/setup", label: "New paper", icon: "plus" },
];

function NavLink({ href, active, icon, children }: { href: string; active: boolean; icon?: IconName; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition ${
        active ? "bg-brand text-brand-ink" : "text-ink-2 hover:bg-surface hover:text-ink"
      }`}
    >
      {icon && <Icon name={icon} className="size-[18px]" />}
      {children}
    </Link>
  );
}

/** Sidebar for the signed-in area on large screens. */
export function AppSidebar() {
  const guest = useGuest();
  const pathname = usePathname();
  const params = useSearchParams();
  const currentSubject = pathname === "/setup" ? params.get("subject") : null;

  return (
    <aside className="sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] w-64 shrink-0 flex-col rounded-[1.75rem] bg-surface-2 px-4 py-6 lg:flex">
      <div className="flex items-center justify-between gap-2 px-2">
        <Logo href="/dashboard" />
        <ThemeToggle />
      </div>
      <nav className="mt-8 space-y-1">
        {links.map((l) => (
          <NavLink key={l.href} href={l.href} icon={l.icon} active={pathname === l.href && !currentSubject}>
            {l.label}
          </NavLink>
        ))}
      </nav>
      <p className="mt-8 px-4 text-xs font-medium text-muted">Subjects</p>
      <nav className="mt-2 space-y-0.5">
        {subjects.map((s) => (
          <Link
            key={s.id}
            href={`/setup?subject=${s.id}`}
            className={`flex items-center gap-3 rounded-full px-4 py-2 text-sm transition ${
              currentSubject === s.id ? "bg-brand text-brand-ink" : "text-ink-2 hover:bg-surface hover:text-ink"
            }`}
          >
            <span className={`size-2 rounded-full ${currentSubject === s.id ? "bg-lime" : "bg-line-strong"}`} />
            {s.short}
          </Link>
        ))}
      </nav>

      {guest && (
        <div className="mt-auto rounded-2xl bg-charcoal p-4 text-white">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-lime font-medium text-lime-ink">{guest.name.charAt(0).toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{guest.name}</p>
              <p className="font-mono text-[11px] text-white/70">{guest.id}</p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-white/75">Guest session saved in this browser.</p>
          <EndSessionButton
            guest={guest}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-medium transition hover:bg-white/20"
          />
        </div>
      )}
    </aside>
  );
}

/** Top bar: the only navigation on small screens, the guest chip on large ones. */
export function AppHeader() {
  const guest = useGuest();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md lg:hidden">
      <div className="flex h-16 items-center gap-4 px-5 sm:px-8">
        <Logo href="/dashboard" />
        <ThemeToggle className="ml-auto" />
        {guest && (
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="Menu"
              className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1"
            >
              <span className="grid size-8 place-items-center rounded-full bg-lime text-sm font-medium text-lime-ink">
                {guest.name.charAt(0).toUpperCase()}
              </span>
              <Icon name="chevronDown" className="size-4 text-muted" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
                <div className="border-b border-line p-4">
                  <p className="font-medium">{guest.name}</p>
                  <p className="font-mono text-sm text-muted">{guest.id}</p>
                  <p className="mt-1 text-xs text-muted">Guest session saved in this browser.</p>
                </div>
                <div className="p-2">
                  {links.map((l) => (
                    <NavLink key={l.href} href={l.href} icon={l.icon} active={pathname === l.href}>
                      {l.label}
                    </NavLink>
                  ))}
                  {subjects.map((s) => (
                    <Link key={s.id} href={`/setup?subject=${s.id}`} className="block rounded-full px-4 py-2 pl-11 text-sm text-ink-2 hover:bg-surface-2">
                      {s.short}
                    </Link>
                  ))}
                </div>
                <div className="border-t border-line p-2">
                  <EndSessionButton
                    guest={guest}
                    className="flex w-full items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-bad hover:bg-bad-soft"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

export function AppHeaderSkeleton() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md lg:hidden">
      <div className="flex h-16 items-center gap-6 px-5 sm:px-8">
        <Logo href="/dashboard" />
        <div className="ml-auto h-10 w-16 animate-pulse rounded-full bg-line/60" />
      </div>
    </header>
  );
}

export function AppSidebarSkeleton() {
  return (
    <aside className="sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] w-64 shrink-0 flex-col rounded-[1.75rem] bg-surface-2 px-4 py-6 lg:flex">
      <div className="px-2">
        <Logo href="/dashboard" />
      </div>
      <div className="mt-8 space-y-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-9 animate-pulse rounded-full bg-line/60" />
        ))}
      </div>
    </aside>
  );
}
