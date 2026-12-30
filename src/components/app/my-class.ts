"use client";

import { useEffect, useState } from "react";

import type { MyClass } from "@/modules/classroom/mine";
import { localDay, statusOf } from "@/modules/homework/shared";

/** How long the answer is shared between the header and the home before it is asked again. */
const FRESH_MS = 30_000;
let shared: { of: string; at: number; ask: Promise<MyClass | null> } | null = null;

const ask = (of: string) => {
  if (!shared || shared.of !== of || Date.now() - shared.at > FRESH_MS)
    shared = {
      of,
      at: Date.now(),
      ask: fetch("/api/v1/me/class", { cache: "no-store" })
        .then(async (r) => (r.ok ? ((await r.json()) as { class: MyClass | null }).class : null))
        .catch(() => null),
    };
  return shared.ask;
};

/**
 * The signed-in student's class. `student`: the student's id when they are in a class, else null (nothing is asked).
 * undefined while it is being asked; null when there is none, or it could not be had.
 */
export function useMyClass(student: string | null) {
  const [got, setGot] = useState<{ of: string; room: MyClass | null } | null>(null);
  useEffect(() => {
    if (!student) return;
    let live = true;
    void ask(student).then((room) => live && setGot({ of: student, room }));
    return () => {
      live = false;
    };
  }, [student]);
  return !student ? null : got?.of === student ? got.room : undefined;
}

/** The homework still to do: not done, nor sent and waiting for the teacher. */
export const homeworkLeft = (room: MyClass | null | undefined) => {
  const today = localDay();
  return (room?.homework ?? []).filter((h) => ["waiting", "late"].includes(statusOf(h, today))).length;
};
