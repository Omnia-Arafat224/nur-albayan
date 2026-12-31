"use client";

import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";

import { drawBookBody, paperGrain } from "./book-body";
import { isStill } from "./loop";
import { clamp } from "./math";
import styles from "./book.module.css";
import { PageFlip } from "./page-flip";

/** Below this the book shows one page at a time. The style sheet has the same number. */
const ONE_PAGE = "(max-width: 640px)";

export interface BookHandle {
  /** Turns from what is open to another page; `commit` changes the page and must do it at once. */
  turn(from: number, to: number, commit: () => void): void;
}

/** A real book: a cover, a block of pages that thins on one side as it thickens on the other, and leaves that bend. */
export function OpenBook({
  ref,
  page,
  label,
  turnLabel,
  onTurn,
  children,
}: {
  ref: Ref<BookHandle>;
  page: number;
  label: string;
  turnLabel: string;
  onTurn(): void;
  children: ReactNode;
}) {
  const book = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const leaves = useRef<HTMLDivElement>(null);
  const flip = useRef<PageFlip | null>(null);

  useImperativeHandle(ref, () => ({
    turn(from, to, commit) {
      flip.current ??= new PageFlip(sheet.current!, leaves.current!, `${styles.sheet} ${styles.paper}`);
      flip.current.turn(from, to, matchMedia(ONE_PAGE).matches, () => flushSync(commit));
    },
  }));

  useEffect(() => {
    book.current!.style.setProperty("--g", paperGrain());
    // The book leans a little towards the pointer.
    const lean = (e: PointerEvent) => {
      if (isStill()) return;
      const r = book.current!.parentElement!.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const x = clamp((e.clientX - r.left) / r.width - 0.5, -1, 1);
      const y = clamp((e.clientY - r.top) / r.height - 0.5, -1, 1);
      book.current!.style.setProperty("--ry", `${(x * 7).toFixed(2)}deg`);
      book.current!.style.setProperty("--rx", `${(-y * 5).toFixed(2)}deg`);
    };
    addEventListener("pointermove", lean, { passive: true });
    return () => {
      removeEventListener("pointermove", lean);
      flip.current?.stop();
    };
  }, []);

  useEffect(() => {
    const draw = () => body.current && drawBookBody(body.current, page, matchMedia(ONE_PAGE).matches);
    const sized = new ResizeObserver(draw);
    sized.observe(body.current!);
    return () => sized.disconnect();
  }, [page]);

  return (
    <div className={styles.place}>
      <div ref={book} className={styles.book} role="group" aria-label={label} dir="rtl">
        <canvas ref={body} className={styles.body} aria-hidden="true" />
        <i className={styles.ribbon} aria-hidden="true" />
        <div ref={sheet} className={styles.sheet}>
          {children}
        </div>
        <button className={styles.corner} type="button" aria-label={turnLabel} onClick={onTurn} />
        <div ref={leaves} className={styles.leaves} aria-hidden="true" inert />
      </div>
    </div>
  );
}
