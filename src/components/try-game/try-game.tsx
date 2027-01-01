"use client";

import { useRef, useState } from "react";

import { useT } from "@/components/app/app-data";
import { useReact } from "@/components/app/reaction";

import book from "./book.module.css";
import { Chest } from "./chest";
import { Fishing } from "./fishing";
import { OpenBook, type BookHandle } from "./open-book";
import { PAINT_VARS } from "./paint";
import styles from "./try-game.module.css";
import { Wheel } from "./wheel";
import { ColouredWord, LESSON, WORDS } from "./words";
import { WritingPad } from "./writing-pad";

const PAGES = ["fishing", "wheel", "chest", "write"] as const;
/** From here on the words beside the book speak to someone who has played. */
const PLAYED = 30;

/**
 * Four small samples of the games in an open book whose pages turn, for someone who has not signed up: the real games
 * ask for an account. Nothing is kept. `join` is the way in, drawn by the page.
 */
export function TryGame({ join }: { join: React.ReactNode }) {
  const t = useT();
  const react = useReact();
  const [page, setPage] = useState(0);
  const [points, setPoints] = useState(0);
  const pages = useRef<BookHandle>(null);
  const open = (to: number) => pages.current?.turn(page, to, () => setPage(to));
  const game = {
    score: points,
    onAnswer: (more: number) => {
      react(more > 0, { silent: true });
      setPoints((p) => p + more);
    },
  };
  return (
    <section id="try" className={styles.try} aria-labelledby="try-title" style={PAINT_VARS}>
      <div className={styles.words}>
        <h2 id="try-title">{t("try.title")}</h2>
        <p className={styles.lead}>{t("try.text")}</p>
        <div className={styles.tabs} role="group" aria-label={t("try.tabs")}>
          {PAGES.map((name, i) => (
            <button key={name} type="button" aria-pressed={i === page} onClick={() => open(i)}>
              {t(`try.${name}`)}
            </button>
          ))}
        </div>
        <p className={styles.how} aria-live="polite">
          {t(`try.${PAGES[page]}.how`)}
        </p>
        <div className={styles.join}>
          {join}
          <p>{t(points >= PLAYED ? "try.played" : "try.more")}</p>
        </div>
      </div>
      <OpenBook
        ref={pages}
        page={page}
        label={t("try.book")}
        turnLabel={t("try.turn")}
        onTurn={() => open((page + 1) % PAGES.length)}
      >
        {page === 0 && <Fishing {...game} />}
        {page === 1 && <Wheel {...game} />}
        {page === 2 && <Chest {...game} />}
        {page === 3 && (
          <>
            <div className={book.printed} aria-hidden="true" lang="ar">
              <span className={book.lesson}>{LESSON}</span>
              <div className={book.grid}>
                {WORDS.map((word) => (
                  <span key={word}>
                    <ColouredWord word={word} />
                  </span>
                ))}
              </div>
            </div>
            <div className={book.beside}>
              <WritingPad />
            </div>
          </>
        )}
      </OpenBook>
    </section>
  );
}
