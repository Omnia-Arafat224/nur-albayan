"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useT } from "@/components/app/app-data";
import { FishingEngine, type Catch } from "./fishing-engine";
import { pointer, runEngine } from "./loop";
import { PAINT } from "./paint";
import { FISH } from "./shapes";
import { WORDS } from "./words";
import styles from "./games.module.css";
import { Score } from "./score";
import type { GameProps } from "./types";

const COLORS = [PAINT.fishYellow, PAINT.fishPink, PAINT.fishMint, PAINT.fishLilac, PAINT.fishPeach];

export function Fishing({ score, onAnswer }: GameProps) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<FishingEngine | null>(null);
  const [{ target, event }, setCatch] = useState<{ target: number; event: Catch["event"] | "start" }>({
    target: 0,
    event: "start",
  });
  // The fish is the one under the finger as it goes down: by the time it lifts, the fish has swum on.
  const pressed = useRef(-1);
  const fishAt = (e: React.PointerEvent) => engine.current?.at(e.nativeEvent.offsetX, e.nativeEvent.offsetY) ?? -1;
  const look = (e: React.PointerEvent<HTMLElement>, fish: number) => {
    if (engine.current) engine.current.over = fish;
    e.currentTarget.style.cursor = fish < 0 ? "" : "pointer";
  };
  const tell = useEffectEvent((c: Catch) => {
    setCatch(c);
    onAnswer(c.event === "caught" ? 10 : 0);
  });
  useEffect(() => {
    const element = box.current!;
    const made = new FishingEngine(element, canvas.current!, (c) => tell(c));
    // Drawn at once: when a page turns to this game, the sea is already on it.
    made.frame(performance.now(), 0);
    element.dataset.ready = "true";
    engine.current = made;
    const stop = runEngine(element, made);
    const move = (e: PointerEvent) => Object.assign(pointer, { x: e.clientX, y: e.clientY });
    addEventListener("pointermove", move, { passive: true });
    return () => {
      stop();
      removeEventListener("pointermove", move);
      engine.current = null;
    };
  }, []);
  return (
    <div ref={box} className={`${styles.game} ${styles.sea}`}>
      {/* Every press goes to the sea, which knows its fish; the buttons are for the keyboard and screen readers. */}
      <canvas
        ref={canvas}
        className={styles.water}
        aria-hidden="true"
        onPointerDown={(e) => (pressed.current = fishAt(e))}
        onPointerMove={(e) => e.pointerType === "mouse" && look(e, fishAt(e))}
        onPointerLeave={(e) => look(e, -1)}
        onClick={() => pressed.current >= 0 && engine.current?.cast(pressed.current)}
      />
      <div className={styles.top}>
        <p className={styles.wanted} aria-live="polite" dir="auto">
          {t(event === "start" ? "try.catch" : event === "caught" ? "try.caught" : "try.missed")}{" "}
          <b lang="ar">{WORDS[target]}</b>
        </p>
        <Score score={score} />
      </div>
      {COLORS.map((color, i) => (
        <button
          key={color}
          className={styles.fish}
          type="button"
          data-fish=""
          style={{ "--c": color } as React.CSSProperties}
          onClick={() => engine.current?.cast(i)}
        >
          <svg aria-hidden="true" viewBox="0 0 124 60" width="124" height="60">
            <path className={styles.shadow} d={FISH.body} transform="translate(0 6)" />
            <path className={styles.dark} d={FISH.tail} />
            <path className={styles.dark} d={FISH.fins} />
            <path d={FISH.body} />
            <path className={styles.shine} d={FISH.shine} />
            <circle cx="106" cy="25" r="5.5" fill={PAINT.white} />
            <circle cx="107.5" cy="25" r="2.8" fill={PAINT.ink} />
          </svg>
          <span className="sr-only">{t("try.fish")} </span>
          <span className={styles.fishWord} lang="ar">
            {WORDS[i]}
          </span>
        </button>
      ))}
    </div>
  );
}
