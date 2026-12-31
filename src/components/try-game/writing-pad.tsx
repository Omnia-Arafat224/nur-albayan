"use client";

import { useRef, useState, type PointerEvent } from "react";

import { useT } from "@/components/app/app-data";

import { pixelRatio } from "./math";
import { PAINT } from "./paint";
import { WORDS } from "./words";
import styles from "./games.module.css";

const INKS = [
  ["red", PAINT.letterRed],
  ["blue", PAINT.blue],
  ["green", PAINT.tealDark],
] as const;

/** Tracing a word with a finger or a mouse, right on the page. */
export function WritingPad() {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const [ink, setInk] = useState(0);

  const place = (e: PointerEvent): [number, number] => [e.nativeEvent.offsetX, e.nativeEvent.offsetY];
  const line = (to: [number, number]) => {
    const c = canvas.current!.getContext("2d")!;
    c.strokeStyle = INKS[ink]![1];
    c.lineWidth = 9;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(...last.current!);
    c.lineTo(...to);
    c.stroke();
    last.current = to;
  };
  const start = (e: PointerEvent<HTMLCanvasElement>) => {
    const el = e.currentTarget;
    const d = pixelRatio();
    const width = Math.round(el.clientWidth * d);
    if (el.width !== width) {
      el.width = width;
      el.height = Math.round(el.clientHeight * d);
      el.getContext("2d")!.scale(d, d);
    }
    el.setPointerCapture(e.pointerId);
    last.current = place(e);
    line(last.current);
  };
  const end = () => {
    last.current = null;
  };
  return (
    <div className={styles.writing}>
      <div className={styles.sheet}>
        <span className={styles.trace} aria-hidden="true">
          {WORDS[3]}
        </span>
        <canvas
          ref={canvas}
          role="img"
          aria-label={t("try.pad.label")}
          onPointerDown={start}
          onPointerMove={(e) => last.current && line(place(e))}
          onPointerUp={end}
          onPointerCancel={end}
        />
      </div>
      <div className={styles.pens}>
        {INKS.map(([name, color], i) => (
          <button
            key={name}
            className={styles.ink}
            type="button"
            aria-label={t(`try.pad.${name}`)}
            aria-pressed={ink === i}
            style={{ "--c": color } as React.CSSProperties}
            onClick={() => setInk(i)}
          />
        ))}
        <button
          className={styles.clear}
          type="button"
          onClick={() => {
            const el = canvas.current!;
            el.getContext("2d")!.clearRect(0, 0, el.width, el.height);
          }}
        >
          {t("try.pad.clear")}
        </button>
      </div>
    </div>
  );
}
