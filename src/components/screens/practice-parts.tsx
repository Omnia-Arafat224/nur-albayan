"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { WORDS_PER_ASK } from "@/lib/rate-limit";
import type { Word } from "@/modules/content/service";

/** The pieces the three parts of «تمريني» share: the coloured band on top, and the words drawn as the book draws them. */

/**
 * The band that opens each part, as on the Review board: the giraffe, what waits here, and one button (`children`).
 * Its tone is the part's own: gold for the day's review, red for the practice box, green for the words learned.
 */
export function PracticeBand({
  tone,
  title,
  lead,
  children,
}: {
  tone: "gold" | "red" | "green";
  title: string;
  lead: string;
  children?: ReactNode;
}) {
  return (
    <section className="nb-due-band nb-anim-rise" data-tone={tone} aria-labelledby="nb-due-title">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
      <img className="nb-due-giraffe" src="/clay/giraffe.svg" alt="" width={96} height={110} />
      <div className="nb-due-text">
        <h2 className="nb-due-title nb-m0" id="nb-due-title">
          {title}
        </h2>
        <p className="nb-m0">{lead}</p>
      </div>
      {children}
    </section>
  );
}

/** The album keeps only item ids: this asks the server for their words, each once, a few at a time. */
export function useAlbumWords(ids: string[]) {
  const [words, setWords] = useState<Map<string, Word>>(new Map());
  const ask = ids.filter((id) => !words.has(id)).join(",");
  useEffect(() => {
    if (!ask) return;
    let live = true;
    // The server gives at most WORDS_PER_ASK words a request, so a big album is asked for in parts.
    const all = ask.split(",");
    (async () => {
      for (let i = 0; i < all.length && live; i += WORDS_PER_ASK) {
        const r = await fetch("/api/v1/words", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ids: all.slice(i, i + WORDS_PER_ASK) }),
        });
        if (!r.ok) return;
        const d = (await r.json()) as { words: Word[] };
        if (live) setWords((was) => new Map([...was, ...d.words.map((w) => [w.id, w] as const)]));
      }
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [ask]);
  return words;
}
