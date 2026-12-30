"use client";

import { useEffect, useRef, useState } from "react";

/** The clay pictures drawn for the site (public/clay). Decoration only: the text beside it says what it means. */
export type ClayName =
  | "giraffe"
  | "teacher"
  | "pencil"
  | "candle"
  | "letter"
  | "house"
  | "butterfly"
  | "camel"
  | "fish"
  | "dove"
  | "sheep"
  | "star"
  | "laurel"
  | "rosette"
  | "corner"
  | "who-student"
  | "who-teacher"
  | "who-parents"
  | "rocket"
  | "dates"
  | "look-light"
  | "look-dark";

/** The pictures with a second, smiling face (scripts/clay-smiles.mjs); the rest only move. */
const SMILES = new Set<ClayName>([
  "giraffe",
  "teacher",
  "pencil",
  "candle",
  "letter",
  "house",
  "camel",
  "fish",
  "dove",
  "sheep",
  "rocket",
  "dates",
  "who-student",
  "who-teacher",
  "who-parents",
]);

/** What a picture belongs to: pointing at any of it wakes the picture. A certificate stays still. */
const HOST = "a,button,label,li,article,.nb-card,.nb-level-panel,.nb-hero-go,.nb-due-band";

/** A clay picture. It smiles and hops once when its card is pointed at, touched or reached with the keyboard. */
export function Clay({
  name,
  width = 48,
  height = width,
  className,
}: {
  name: ClayName;
  width?: number;
  height?: number;
  className?: string;
}) {
  const pic = useRef<HTMLImageElement>(null);
  const [happy, setHappy] = useState(false);
  useEffect(() => {
    const img = pic.current;
    if (!img || img.closest(".nb-cert")) return;
    const host = img.closest<HTMLElement>(HOST) ?? img;
    const wake = () => setHappy(true);
    const rest = () => setHappy(false);
    const focus = () => host.matches(":focus-visible") && wake();
    host.addEventListener("pointerenter", wake);
    host.addEventListener("pointerleave", rest);
    host.addEventListener("focus", focus);
    host.addEventListener("blur", rest);
    return () => {
      host.removeEventListener("pointerenter", wake);
      host.removeEventListener("pointerleave", rest);
      host.removeEventListener("focus", focus);
      host.removeEventListener("blur", rest);
    };
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small local SVG
    <img
      ref={pic}
      className={className}
      src={`/clay/${name}.svg${happy && SMILES.has(name) ? "#ok" : ""}`}
      alt=""
      width={width}
      height={height}
      data-happy={happy || undefined}
    />
  );
}

export type PictureMood = "wait" | "ok" | "bad";

/**
 * The clay picture of a picture word (public/clay/words, made by scripts/clay-words.mjs). One file holds its faces, the
 * address's last part picks one: waiting, smiling after a right answer, worried after a miss. Decoration only.
 */
export function WordPicture({
  name,
  mood = "wait",
  width = 230,
}: {
  name: string;
  mood?: PictureMood;
  width?: number;
}) {
  const face = mood === "wait" ? "" : `#${mood}`;
  // eslint-disable-next-line @next/next/no-img-element -- a small local SVG
  return <img src={`/clay/words/${name}.svg${face}`} alt="" width={width} height={width} />;
}
