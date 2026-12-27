"use client";

import { useSyncExternalStore } from "react";

/** One shared one-second clock for every component that shows a countdown. */
let current = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const subscribers = new Set<() => void>();

function subscribe(callback: () => void) {
  subscribers.add(callback);
  if (!timer) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      subscribers.forEach((s) => s());
    }, 1000);
  }
  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** Current time in ms, ticking each second. 0 during server rendering. */
export function useNow(): number {
  return useSyncExternalStore(
    subscribe,
    () => current || (current = Date.now()),
    () => 0,
  );
}
