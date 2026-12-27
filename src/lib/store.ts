"use client";

import { useSyncExternalStore } from "react";
import { scoreSession, type Attempt, type ExamSession } from "./exam";

/**
 * Progress for each guest lives in this browser's localStorage, keyed by the
 * candidate number in the guest cookie. To move progress to a server later,
 * replace the read/write functions here; the rest of the app uses this module only.
 */

export interface GuestData {
  version: 1;
  attempts: Attempt[];
  active: ExamSession | null;
}

const MAX_ATTEMPTS = 300;
const EMPTY: GuestData = { version: 1, attempts: [], active: null };
const keyFor = (guestId: string) => `radboard:v1:${guestId}`;

const cache = new Map<string, GuestData>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function read(guestId: string): GuestData {
  const hit = cache.get(guestId);
  if (hit) return hit;
  let data = EMPTY;
  try {
    const raw = window.localStorage.getItem(keyFor(guestId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.version === 1 && Array.isArray(parsed.attempts)) data = parsed;
    }
  } catch {
    // Unreadable storage: start empty.
  }
  cache.set(guestId, data);
  return data;
}

function write(guestId: string, update: (data: GuestData) => GuestData) {
  const next = update(read(guestId));
  cache.set(guestId, next);
  try {
    window.localStorage.setItem(keyFor(guestId), JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep working from memory for this visit.
  }
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("radboard:")) {
      cache.clear();
      notify();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** This guest's saved data, or null while rendering on the server and hydrating. */
export function useGuestData(guestId: string): GuestData | null {
  return useSyncExternalStore(
    subscribe,
    () => read(guestId),
    () => null,
  );
}

export function startSession(guestId: string, session: ExamSession) {
  write(guestId, (d) => ({ ...d, active: session }));
}

export function updateActive(guestId: string, update: (s: ExamSession) => ExamSession) {
  write(guestId, (d) => (d.active ? { ...d, active: update(d.active) } : d));
}

export function discardActive(guestId: string) {
  write(guestId, (d) => ({ ...d, active: null }));
}

/** Scores the active session, files it under attempts and returns its id. */
export function submitActive(guestId: string, timedOut = false): string | null {
  const active = read(guestId).active;
  if (!active) return null;
  const attempt = scoreSession(active, timedOut);
  write(guestId, (d) => ({
    ...d,
    active: null,
    attempts: [...d.attempts.filter((a) => a.id !== attempt.id), attempt].slice(-MAX_ATTEMPTS),
  }));
  return attempt.id;
}

export function eraseGuest(guestId: string) {
  cache.delete(guestId);
  try {
    window.localStorage.removeItem(keyFor(guestId));
  } catch {
    // Nothing to erase.
  }
  notify();
}
