"use client";

import type { Item } from "@/modules/content/service";
import { keepsStill } from "@/modules/effects";

import { type PictureMood, WordPicture } from "./clay";
import { BigWord } from "./word";

/** What is on a big card: the word, under its clay picture on the picture-word pages. The picture reacts to `mood`. */
export function CardFace({ item, kind, mood = "wait" }: { item: Item; kind?: string; mood?: PictureMood }) {
  const word = <BigWord segments={item.segments} card={item.card} kind={kind} />;
  if (!item.picture) return word;
  const move = keepsStill(item.picture)
    ? ""
    : { wait: "nb-anim-breathe", ok: "nb-anim-leap", bad: "nb-anim-nod" }[mood];
  return (
    <span className="nb-picword">
      <span key={mood} className={`nb-picword-pic ${move}`}>
        <WordPicture name={item.picture} mood={mood} />
      </span>
      {word}
    </span>
  );
}
