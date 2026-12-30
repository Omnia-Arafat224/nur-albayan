"use client";

import { useState, useSyncExternalStore } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { Clay, type ClayName } from "@/components/book/clay";
import { Shower } from "@/components/book/effect";
import { tokenVar } from "@/components/book/word";
import { greetingKey, type Season, SEASONS } from "@/modules/season";

const still = () => () => {};

/** Today's season, as marked on the page before the first paint; null on the server and on ordinary days. */
export const useSeason = () =>
  useSyncExternalStore<Season | null>(
    still,
    () => SEASONS.find((s) => s === document.documentElement.dataset.season) ?? null,
    () => null,
  );

/** The season's drawing; Ramadan keeps the drawing of the visit. */
export const SEASON_PIC: Record<Season, ClayName | null> = { ramadan: null, fitr: "butterfly", adha: "sheep" };

/** The season's greeting: the administrator's own words when they wrote some. */
export function useGreeting(season: Season | null) {
  const { catalog } = useApp();
  const t = useT();
  if (!season) return null;
  const own = catalog.settings[greetingKey(season)];
  const text = typeof own === "string" ? own.trim() : "";
  // One text for every language: marked with its own, so it reads and is spoken right.
  const mark = /[\u0600-\u06ff]/.test(text) ? ({ lang: "ar", dir: "rtl" } as const) : {};
  return { text: text || t(`season.${season}.greeting`), hello: text || t(`season.${season}.hello`), mark };
}

/** Where the browser keeps the Eid whose ribbons it has already shown. */
const SHOWN = "nur-albayan.season.ribbons";

/** Eid's ribbons: once as the reader comes in, not again on the same feast. */
function firstTime() {
  const feast = `fitr-${new Date().getFullYear()}`;
  try {
    if (window.localStorage.getItem(SHOWN) === feast) return false;
    window.localStorage.setItem(SHOWN, feast);
    return true;
  } catch {
    return false;
  }
}

/**
 * The season's band at the very top of every page, above the header: lanterns or bunting, and the greeting. It has
 * its own room, so it never covers a word, and it is left out of the lesson, the games and the board (book.css). Its
 * height is kept from the first paint by <html data-season>.
 */
export function SeasonBand() {
  const season = useSeason();
  return <div className="nb-season nb-no-print">{season && <Band season={season} />}</div>;
}

function Band({ season }: { season: Season }) {
  const greeting = useGreeting(season);
  const [ribbons] = useState(() => season === "fitr" && firstTime());
  const pic = SEASON_PIC[season];
  return (
    <>
      <SeasonArt season={season} />
      <p className="nb-season-greeting" {...greeting?.mark}>
        {pic && <Clay name={pic} width={30} height={30} />}
        {greeting?.text}
      </p>
      {ribbons && <Shower seed={3} />}
    </>
  );
}

const FLAGS: Record<"fitr" | "adha", string[]> = {
  fitr: ["red", "blue", "teal", "highlight", "purple"],
  adha: ["green.deep", "highlight", "teal", "gold"],
};
const HALF = 800;
const SWAG = 200;

/** What hangs at the top: drawn from the middle outwards, so a phone shows the middle and a wide screen the rest. */
export function SeasonArt({ season }: { season: Season }) {
  return (
    <svg
      className="nb-season-art"
      viewBox={`${-HALF} 0 ${2 * HALF} 72`}
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
    >
      {season === "ramadan" ? <Night /> : <Bunting colours={FLAGS[season]} />}
    </svg>
  );
}

function Bunting({ colours }: { colours: string[] }) {
  const swags = Array.from({ length: (2 * HALF) / SWAG }, (_, i) => -HALF + i * SWAG);
  return swags.map((x, s) => (
    <g key={x}>
      <path d={`M${x} 2q${SWAG / 2} 28 ${SWAG} 0`} fill="none" stroke={tokenVar("color.gold")} strokeWidth={2} />
      {[1, 2, 3, 4, 5].map((n) => {
        const at = n / 6;
        return (
          <path
            key={n}
            className="nb-season-flag nb-anim-flutter"
            style={{ animationDelay: `${-n * 240}ms` }}
            d={`M${x + SWAG * at - 9} ${2 + 56 * at * (1 - at)}h18l-9 18z`}
            fill={tokenVar(`color.${colours[(s * 5 + n) % colours.length]}`)}
          />
        );
      })}
    </g>
  ));
}

const LANTERNS = [
  [-130, 10],
  [122, 16],
  [-330, 18],
  [350, 6],
  [-600, 8],
  [610, 18],
];
const STARS = [
  [-88, 12, 5],
  [-215, 26, 6],
  [168, 50, 4],
  [430, 34, 6],
  [-430, 44, 5],
  [-510, 16, 4],
  [520, 18, 5],
  [-700, 40, 6],
  [710, 40, 5],
];

function Night() {
  const gold = tokenVar("color.gold");
  const light = tokenVar("color.highlight");
  return (
    <>
      <path transform="translate(-116 -4) scale(.7)" d="M246 12a18 18 0 1 0 14 28a15 15 0 1 1 -14 -28z" fill={light} />
      {STARS.map(([x, y, r]) => (
        <path
          key={x}
          className="nb-season-star nb-anim-twinkle"
          style={{ animationDelay: `${(x % 7) * 180 - 1400}ms` }}
          d={`M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z`}
          fill={light}
        />
      ))}
      {LANTERNS.map(([x, len], i) => (
        <g key={x} className="nb-season-lantern nb-anim-swing" style={{ animationDelay: `${-i * 500}ms` }}>
          <path d={`M${x} 0v${len}`} stroke={gold} strokeWidth={2} />
          <g transform={`translate(${x - 16} ${len})`}>
            <path d="M8 0h16l-2 6H10z" fill={gold} />
            <path d="M6 6h20l4 14-4 18H6L2 20z" fill={light} stroke={gold} strokeWidth={2} />
            <path d="M10 10h12l2 10-2 14H10L8 20z" fill={tokenVar("color.pill.yellow.fill")} />
            <path d="M16 6v32M4 20h24" stroke={gold} strokeWidth={1.5} />
            <path d="M8 38h16l-3 6h-10z" fill={gold} />
          </g>
        </g>
      ))}
    </>
  );
}
