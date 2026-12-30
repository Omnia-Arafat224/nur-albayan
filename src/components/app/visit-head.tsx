"use client";

import { LangSwitch } from "@/components/app/lang-switch";
import { tokenVar } from "@/components/book/word";

import { Brand } from "./header";

/**
 * The light header of the pages opened without the book's own bar (the front page, a homework's link): the book's
 * colours, its name, the language button, and what the page adds.
 */
export function VisitHead({
  start,
  children,
}: {
  start?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="nb-visit-head">
      <span className="nb-visit-strip" aria-hidden="true">
        {["magenta", "red", "teal", "blue"].map((c) => (
          <i key={c} style={{ background: tokenVar(`color.${c}`) }} />
        ))}
      </span>
      <div className="nb-visit-bar">
        <Brand />
        {start}
        <LangSwitch className="nb-visit-link" />
        {children}
      </div>
    </header>
  );
}
