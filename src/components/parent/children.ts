"use client";

import { useSyncExternalStore, useEffect } from "react";

import type { LinkedChild } from "@/modules/classroom/children";
import type { LocalProfile } from "@/modules/progress/local";

/** The children linked by their class card, asked once for the parent's pages and again after a change. */
let held: LinkedChild[] | null = null;
let asking: Promise<void> | null = null;
const listeners = new Set<() => void>();

export function refreshLinked() {
  asking = fetch("/api/v1/me/children", { cache: "no-store" })
    .then(async (r) => (r.ok ? ((await r.json()) as { children: LinkedChild[] }).children : (held ?? [])))
    .catch(() => held ?? [])
    .then((list) => {
      held = list;
      listeners.forEach((l) => l());
    });
  return asking;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** What the class of this child says, null for a child in no class; undefined while it is asked. */
export function useLinkedChild(child: LocalProfile | null): LinkedChild | null | undefined {
  const list = useSyncExternalStore(subscribe, () => held, () => null);
  // Each page asks afresh, showing what it already has meanwhile: homework may have come since.
  useEffect(() => void refreshLinked(), []);
  if (!child) return null;
  if (!list) return undefined;
  return list.find((c) => c.studentId === child.link?.studentId) ?? null;
}
