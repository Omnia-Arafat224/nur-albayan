"use client";

import { Icon } from "@/components/book/icon";
import { ScrollBox } from "@/components/book/parts";

/**
 * One group of settings under its title, so a settings page is a short list of titles. Those with the same `one` open one
 * at a time, and a long group scrolls in its own box. `row` is for a group inside a card, under the card's own title.
 */
export function SettingFold({
  title,
  icon,
  one,
  open = false,
  row = false,
  id,
  children,
}: {
  title: string;
  icon: string;
  one: string;
  /** Open as the page opens. */
  open?: boolean;
  row?: boolean;
  id?: string;
  children: React.ReactNode;
}) {
  const H = row ? "h3" : "h2";
  return (
    <details id={id} name={one} open={open} className={`nb-unfold ${row ? "nb-unfold-row" : "nb-card"}`}>
      <summary>
        <span className="nb-panel-icon" aria-hidden="true">
          <Icon name={icon} size={24} />
        </span>
        <H className={`${row ? "nb-h3" : "nb-h2"} nb-m0`}>{title}</H>
        <span className="nb-start-chev" aria-hidden="true" />
      </summary>
      <ScrollBox label={title}>
        <div className="nb-set-list">{children}</div>
      </ScrollBox>
    </details>
  );
}
