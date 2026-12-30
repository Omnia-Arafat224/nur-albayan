"use client";

import { useSetting } from "@/components/app/sound";
import { seededRandom } from "@/lib/random";
import type { EffectKind } from "@/modules/effects";
import { cssVar } from "@/modules/theme/css";

const line = (p: string) => `var(${cssVar(`color.pill.${p}.line`)})`;
/** The book's colours for pieces, so a theme recolours them too. */
const COLOURS = ["pink", "yellow", "sky", "mint", "rose", "peach", "lavender", "green"].map(line);
const GOLD = `var(${cssVar("color.highlight")})`;
const STAR = "M12 2l2.9 6.2 6.8.8-5 4.6 1.4 6.7L12 17l-6.1 3.3 1.4-6.7-5-4.6 6.8-.8z";
const SPARK = "M12 0C13 9 15 11 24 12 15 13 13 15 12 24 11 15 9 13 0 12 9 11 11 9 12 0Z";

type Piece = {
  /** The motion's key in seed/motion.json. */
  move: string;
  /** A drawn star or spark; without it the piece is a box styled by its class. */
  path?: string;
  look?: string;
  x: number;
  y: number;
  w: number;
  h?: number;
  colour?: string;
  dx?: number;
  dy?: number;
  rot?: number;
  delay?: number;
};

const ring = (x: number, y: number, w: number, colour: string, delay = 0): Piece => ({
  move: "fx-ring",
  look: "ring",
  x,
  y,
  w,
  colour,
  delay,
});
const sparks = (points: number[][], colour: string): Piece[] =>
  points.map(([x, y, w], i) => ({ move: "fx-spark", path: SPARK, x, y, w, colour, delay: i * 60 }));
/** `n` stars opening in a circle from the middle of the stage. */
const starRing = (n: number, w: number, reach: number): Piece[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return {
      move: "fx-star",
      path: STAR,
      x: 120 - w / 2,
      y: 110 - w / 2,
      w,
      colour: COLOURS[i % COLOURS.length],
      dx: Math.round(Math.cos(a) * reach),
      dy: Math.round(Math.sin(a) * reach),
    };
  });
const row = (n: number, make: (i: number, r: () => number) => Piece) => {
  const r = seededRandom(n * 7);
  return Array.from({ length: n }, (_, i) => make(i, r));
};

/** Each effect's pieces on a stage of 240 by 240, its middle at 120, 110 (EffectsMap board). */
const PIECES: Record<EffectKind, Piece[]> = {
  stars: starRing(6, 18, 66),
  streak: [ring(30, 20, 180, GOLD), ...starRing(8, 26, 96)],
  balloons: row(6, (i, r) => ({
    move: "fx-rise",
    look: i % 2 ? "bubble" : "balloon",
    x: 20 + i * 34,
    y: 230,
    w: i % 2 ? 22 : 26,
    h: i % 2 ? 22 : 32,
    colour: COLOURS[(i * 3) % COLOURS.length],
    dx: Math.round(r() * 30 - 15),
    delay: i * 50,
  })),
  shine: [
    ring(40, 30, 160, GOLD),
    ring(40, 30, 160, GOLD, 200),
    ...sparks(
      [
        [48, 40, 16],
        [182, 52, 20],
        [196, 150, 16],
        [36, 160, 20],
      ],
      GOLD,
    ),
  ],
  rings: [
    ring(40, 30, 160, line("pink")),
    ring(40, 30, 160, line("sky"), 200),
    ...[
      [60, 50],
      [168, 50],
      [60, 150],
      [168, 150],
    ].map(([x, y], i): Piece => ({
      move: "fx-star",
      path: STAR,
      x,
      y,
      w: 16,
      colour: line(i % 2 ? "sky" : "pink"),
      dx: i % 2 ? 14 : -14,
      dy: i < 2 ? -14 : 14,
      delay: 150,
    })),
  ],
  rays: [
    ring(60, 50, 120, line("pink")),
    ...row(12, (i) => ({
      move: "fx-ray",
      look: "ray",
      x: 117,
      y: 97,
      w: 6,
      h: 26,
      colour: COLOURS[i % COLOURS.length],
      rot: i * 30,
    })),
  ],
  halo: [
    { move: "fx-halo", look: "halo", x: 20, y: 10, w: 200 },
    ...sparks(
      [
        [44, 34, 14],
        [188, 44, 18],
        [200, 150, 12],
        [30, 160, 16],
      ],
      GOLD,
    ),
  ],
  gold: sparks(
    [
      [40, 40, 16],
      [190, 36, 20],
      [200, 150, 14],
      [36, 150, 18],
      [118, 14, 14],
    ],
    GOLD,
  ),
  bubbles: row(7, (i, r) => ({
    move: "fx-rise",
    look: "bubble",
    x: 24 + i * 28,
    y: 230,
    w: 16 + (i % 3) * 6,
    colour: line("sky"),
    dx: Math.round(r() * 24 - 12),
    delay: i * 45,
  })),
  petals: row(9, (i, r) => ({
    move: "fx-fall",
    look: "petal",
    x: 16 + i * 23,
    y: -10,
    w: 12,
    h: 16,
    colour: line(i % 2 ? "rose" : "pink"),
    dx: Math.round(r() * 40 - 20),
    delay: Math.round(r() * 300),
  })),
  trail: row(8, (i) => ({
    move: "fx-trail",
    path: STAR,
    x: -20,
    y: 150 - i * 4,
    w: 12 + (i % 3) * 5,
    colour: COLOURS[(i + 1) % COLOURS.length],
    dy: -60 - i * 10,
    delay: i * 40,
  })),
  sparks: sparks(
    [
      [40, 40, 18],
      [190, 40, 22],
      [200, 140, 16],
      [30, 150, 20],
      [116, 10, 16],
      [170, 190, 14],
    ],
    GOLD,
  ),
  rain: [],
};
/** Where the small effect plays over the card (stages in book.css): all around it, or once in its middle. */
const ONCE = new Set<EffectKind>(["streak", "rays", "halo", "rings", "shine", "rain"]);

function Bit({ p }: { p: Piece }) {
  const style = {
    left: p.x,
    top: p.y,
    width: p.w,
    height: p.h ?? p.w,
    color: p.colour,
    "--dx": `${p.dx ?? 0}px`,
    "--dy": `${p.dy ?? 0}px`,
    "--rot": `${p.rot ?? 0}deg`,
    animationDelay: p.delay ? `${p.delay}ms` : undefined,
  } as React.CSSProperties;
  if (p.path)
    return (
      <svg className={`nb-anim-${p.move}`} viewBox="0 0 24 24" style={style} fill="currentColor">
        <path d={p.path} />
      </svg>
    );
  return <span className={`nb-fx-${p.look} nb-anim-${p.move}`} style={style} />;
}

/** One small cloud and its two drops: the only effect of a miss anywhere. Its colour is the unit's (--fx-tint). */
function Cloud() {
  return (
    <>
      <svg className="nb-fx-cloud nb-anim-fx-cloud" viewBox="0 0 60 40">
        <path className="puff" d="M12 36a10 10 0 0 1 0-20 14 14 0 0 1 26-6 11 11 0 0 1 12 16 8 8 0 0 1-4 10z" />
        <circle cx="24" cy="24" r="1.8" />
        <circle cx="34" cy="24" r="1.8" />
        <path className="mouth" d="M26 31q3-2 6 0" />
      </svg>
      {[0, 1].map((i) => (
        <svg key={i} className="nb-fx-drop nb-anim-fx-drop" viewBox="0 0 10 14">
          <path d="M5 0Q10 8 5 14 0 8 5 0Z" />
        </svg>
      ))}
    </>
  );
}

/**
 * The small effect of one answer, over the card it belongs to (its parent is positioned). It never takes a click and
 * ends by itself. Change `at` to play it again. Hidden with less motion (book.css).
 */
export function Effect({ kind, at, tint }: { kind: EffectKind; at: number; tint?: string | null }) {
  const stages = ONCE.has(kind) ? 1 : 5;
  return (
    <span
      key={`${kind}-${at}`}
      className="nb-fx"
      data-kind={kind}
      aria-hidden="true"
      style={tint ? ({ "--fx-tint": `var(${cssVar(tint)})` } as React.CSSProperties) : undefined}
    >
      {(kind === "shine" || kind === "gold") && (
        <span className="nb-fx-sweep nb-anim-fx-sweep" data-gold={kind === "gold" || undefined} />
      )}
      {Array.from({ length: stages }, (_, s) => (
        <span key={s} className="nb-fx-stage" data-once={stages === 1 || undefined}>
          {kind === "rain" ? <Cloud /> : PIECES[kind].map((p, i) => <Bit key={i} p={p} />)}
        </span>
      ))}
    </span>
  );
}

/**
 * Ribbons falling over the whole screen, once. Only for the big moments: a page finished, a certificate, homework
 * handed in, a class joined, a unit or a badge earned (Moments board). Hidden with less motion, and with "Sounds and
 * cheers" off.
 */
export function Shower({ seed = 7 }: { seed?: number }) {
  const on = useSetting<unknown>("sound.enabled", true) !== false;
  if (!on) return null;
  const r = seededRandom(seed);
  return (
    <div className="nb-shower" aria-hidden="true">
      {Array.from({ length: 54 }, (_, i) => (
        <span
          key={i}
          className="nb-anim-ribbon"
          style={
            {
              left: `${(r() * 100).toFixed(1)}%`,
              width: 6 + Math.round(r() * 6),
              height: 14 + Math.round(r() * 14),
              background: COLOURS[i % COLOURS.length],
              borderRadius: r() > 0.7 ? 999 : 2,
              "--dx": `${Math.round(r() * 160 - 80)}px`,
              "--rot": `${Math.round(r() * 720 - 360)}deg`,
              animationDelay: `${Math.round(r() * 900)}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
