"use client";

import { useSyncExternalStore } from "react";

/**
 * What the teaching bar knows of the class timer: whether it can be set here, and the time left while one runs. The
 * timer (class-timer.tsx) says so; the bar's button opens its window through `openTimer`.
 */
export type TimerState = { ready: boolean; left: string | null };
const NONE: TimerState = { ready: false, left: null };
let state = NONE;
let open: (() => void) | null = null;
const listeners = new Set<() => void>();

export function tellTimer(next: TimerState, opener: (() => void) | null) {
  open = opener;
  if (next.ready === state.ready && next.left === state.left) return;
  state = next;
  listeners.forEach((l) => l());
}
export const openTimer = () => open?.();
export const useTimerState = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => NONE,
  );
