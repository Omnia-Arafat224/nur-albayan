"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { useSetting, useSound } from "@/components/app/sound";
import { Effect } from "@/components/book/effect";
import { Icon } from "@/components/book/icon";
import { cheerOf } from "@/modules/feedback";
import { effectOf, isStreak } from "@/modules/effects";
import type { CueKey } from "@/modules/sound/cues";

type Reaction = { right: boolean; page?: number; at: number; silent?: boolean };

const listeners = new Set<(r: Reaction) => void>();
let count = 0;

/**
 * One answer in a game: its sound, and over the screen the same reaction as on the cards (a word of praise with the
 * unit's own small effect, or a kind word and the little cloud). `cue` replaces the sound (a round won); null keeps
 * it quiet for a game that has played its own. `silent` leaves the words out: the sound and the effect alone.
 */
export function useReact() {
  const play = useSound();
  return useCallback(
    (right: boolean, { page, cue, silent }: { page?: number; cue?: CueKey | null; silent?: boolean } = {}) => {
      if (cue !== null) play(cue ?? (right ? "correct" : "again"));
      const r = { right, page, silent, at: ++count };
      listeners.forEach((l) => l(r));
    },
    [play],
  );
}

/** How long the word stays. */
const SHOW_MS = 1900;

/** Mounted once in the layout, over everything and never in the way of a press. Quiet with "Sounds and cheers" off. */
export function ReactionHost() {
  const { feedback, lessons } = useApp();
  const t = useT();
  const path = usePathname();
  const on = useSetting<unknown>("sound.enabled", true) !== false;
  const [now, setNow] = useState<(Reaction & { run: number; path: string }) | null>(null);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    // Right answers in a row, counted again on another page.
    const l = (r: Reaction) =>
      setNow((was) => ({ ...r, path, run: r.right ? (was?.path === path ? was.run : 0) + 1 : 0 }));
    listeners.add(l);
    return () => void listeners.delete(l);
  }, [path]);
  useEffect(() => {
    if (!now) return;
    const id = window.setTimeout(() => setShown(now.at), SHOW_MS);
    return () => window.clearTimeout(id);
  }, [now]);
  if (!on || !now || now.at === shown || now.path !== path) return null;
  const lesson = lessons.find((l) => l.bookPage === now.page);
  const cheers = feedback.filter((f) => f.kind === "correct" && f.text.trim());
  const word = !now.right
    ? t(`cards.miss.${(now.at % 3) + 1}`)
    : isStreak(now.run)
      ? t("cards.inARow", { n: now.run })
      : cheerOf(cheers, now.at);
  // The games say the answer aloud themselves (announce), so this is for the eye only.
  return (
    <div className="nb-react" aria-hidden="true">
      <Effect
        at={now.at}
        tint={lesson?.stageTagToken}
        kind={now.right ? effectOf({ unit: lesson?.stagePosition ?? 0, run: now.run }) : "rain"}
      />
      {word && !now.silent && (
        <span key={now.at} className="nb-praise-pill nb-anim-pop" data-miss={now.right ? undefined : ""}>
          {now.right && <Icon name="star" size={32} />} {word}
        </span>
      )}
    </div>
  );
}
