import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import Link from "@/components/app/link";
import { useT } from "@/components/app/app-data";
import { Icon } from "./icon";
import { pillVars, tokenVar } from "./word";

/**
 * The place of a row that is still being asked for: a picture's square and lines of text in soft grey with a light
 * sweeping over them, so a slow connection shows "coming", never an empty card.
 */
export function Coming({ lines = 2 }: { lines?: number }) {
  return (
    <span className="nb-coming" aria-hidden="true">
      <i />
      <span>
        {Array.from({ length: lines }, (_, k) => (
          <i key={k} />
        ))}
      </span>
    </span>
  );
}

/** The book's ribbon tag (unit, lesson, "read and observe"); colour is a token key. */
export function Ribbon({
  colour,
  children,
  ...rest
}: { colour: string; children: React.ReactNode } & React.AriaAttributes) {
  return (
    <span
      className="nb-ribbon"
      style={{ background: tokenVar(colour) }}
      {...rest}
    >
      {children}
    </span>
  );
}

export function Tag({
  palette,
  children,
  ...rest
}: { palette: string; children: React.ReactNode } & React.AriaAttributes) {
  return (
    <span className="nb-tag" style={pillVars(palette)} {...rest}>
      {children}
    </span>
  );
}

/** Progress bar; value 0..1, colour from a pill palette's line. */
/** A progress bar. `label` is required: a reader hears only "progress bar, 40%" without it. */
export function Meter({
  value,
  palette = "lime",
  label,
}: {
  value: number;
  palette?: string;
  label: string;
}) {
  const pct = `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`;
  return (
    <div
      className="nb-meter"
      role="progressbar"
      aria-valuenow={Math.round(value * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      style={{ ...pillVars(palette), "--v": pct } as React.CSSProperties}
    >
      <span />
    </div>
  );
}

/** Accuracy ring that draws itself (motion "draw"). */
export function Ring({
  value,
  size = 132,
  label,
  text,
}: {
  value: number;
  size?: number;
  label: string;
  text: string;
}) {
  const r = size / 2 - 10;
  const c = Math.round(2 * Math.PI * r);
  const h = size / 2;
  return (
    <div className="nb-ring" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
      >
        <circle
          cx={h}
          cy={h}
          r={r}
          fill="none"
          stroke={tokenVar("color.pill.gray.fill")}
          strokeWidth="14"
        />
        <circle
          className="nb-anim-draw"
          style={{ "--nb-ring-length": c } as React.CSSProperties}
          cx={h}
          cy={h}
          r={r}
          fill="none"
          stroke={tokenVar("color.green")}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={Math.round(c * (1 - value))}
          transform={`rotate(-90 ${h} ${h})`}
        />
      </svg>
      <span className="nb-ring-text">
        <b style={{ fontSize: Math.round(size / 4.4) }}>{text}</b>
        <span className="nb-muted">{label}</span>
      </span>
    </div>
  );
}

/** Mastery dots: n of total reads right in a row. */
export function Dots({
  n,
  total,
  label,
}: {
  n: number;
  total: number;
  label: string;
}) {
  return (
    <span className="nb-dots" role="img" aria-label={label}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < n ? "on" : undefined} />
      ))}
    </span>
  );
}

/**
 * A count or a score on its own. An Arabic zero is a small dot and reads as punctuation beside a star or a colon,
 * so a lone zero is drawn larger and bolder (still the digit, still read as zero).
 */
export function Num({ n }: { n: number }) {
  const t = useT();
  return n === 0 ? (
    <span className="nb-zero">{t.num(0)}</span>
  ) : (
    <>{t.num(n)}</>
  );
}

export type KpiItem = {
  icon: string;
  pal: string;
  value: React.ReactNode;
  label: React.ReactNode;
  sub?: React.ReactNode;
};
const KPI_LAYOUT = {
  four: "nb-kpis-4",
  six: "nb-kpis-6",
  wide: "nb-effort-kpis",
} as const;
const KPI_LOOK = { tile: "", card: " nb-kpis-card", plain: " nb-kpis-plain" } as const;

/**
 * Figures in coloured tiles: the icon beside, the number, what it counts and an optional line under it. Every
 * figure row on the site is drawn here. `four` keeps four in a row or two and two; `wide` gives each tile room for
 * a long number. The `card` look is a white card with the icon in a small coloured square and what it counts
 * in its colour above the number (the session summary). The `plain` look is a big number in its colour over a thin
 * line of it, with no icon (the teacher's dashboard).
 */
export function Kpis({
  items,
  layout,
  look = "tile",
}: {
  items: KpiItem[];
  layout?: keyof typeof KPI_LAYOUT;
  look?: keyof typeof KPI_LOOK;
}) {
  return (
    <div
      className={`nb-grid nb-kpis${layout ? ` ${KPI_LAYOUT[layout]}` : ""}${KPI_LOOK[look]}`}
    >
      {items.map((k, i) => (
        <div key={i} className="nb-kpi" style={pillVars(k.pal)}>
          {look !== "plain" && <Icon name={k.icon} size={30} tone={k.pal} />}
          <b>{k.value}</b>
          <span>{k.label}</span>
          {k.sub != null && <span className="nb-muted nb-small">{k.sub}</span>}
        </div>
      ))}
    </div>
  );
}

/**
 * The head of a page, in its own card: the page's one heading, an intro line, and on the far side a picture (hidden
 * on a phone) or something else (a count, a level). Whatever else the head holds follows inside the card. Every
 * page starts with it, so a page's title and intro look the same everywhere. `level` 2 is for a page shown inside
 * another page, under that page's own heading.
 */
/** A long list in a box that scrolls by itself, so the page stays about a screen tall. `label` says what is in it. */
export function ScrollBox({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="nb-scroll-y" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}

export function PageHead({
  title,
  intro,
  icon,
  side,
  level = 1,
  className,
  headId,
  row = "nb-spread nb-page-head-row",
  back,
  bare = false,
  children,
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  icon?: { name: string; tone: string };
  side?: React.ReactNode;
  level?: 1 | 2;
  className?: string;
  headId?: string;
  /** The layout of the title beside its far side, for a head whose far side is wide (a picker and a button). */
  row?: string;
  /** A square back button before the title (a screen inside a page: its menu is one step back). */
  back?: {
    href: string;
    label: string;
    onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  };
  /** Drawn on the page itself, not in a card. */
  bare?: boolean;
  children?: React.ReactNode;
}) {
  const head =
    level === 1 ? (
      <h1 className="nb-h1" id={headId}>
        {title}
      </h1>
    ) : (
      <h2 className="nb-h2" id={headId}>
        {title}
      </h2>
    );
  const words = (
    <>
      {head}
      {intro != null && <p className="nb-sub">{intro}</p>}
    </>
  );
  const text = back ? (
    <div className="nb-page-head-back">
      <Link
        href={back.href}
        className="nb-back-square nb-tr-press"
        aria-label={back.label}
        onClick={back.onClick}
      >
        <Icon name="back" size={22} tone="lavender" />
      </Link>
      <div className="nb-page-head-text">{words}</div>
    </div>
  ) : (
    words
  );
  const far =
    side ??
    (icon && (
      <span className="nb-hide-phone nb-flex">
        <Icon name={icon.name} size={64} tone={icon.tone} />
      </span>
    ));
  return (
    <section
      className={`${bare ? "nb-page-head-bare" : "nb-card"} nb-anim-rise${className ? ` ${className}` : ""}`}
    >
      {far ? (
        <div className={row}>
          <div className="nb-page-head-text">{text}</div>
          {far}
        </div>
      ) : (
        text
      )}
      {children}
    </section>
  );
}

/**
 * A sheet printed by itself, with nothing of the page around it: it prints as soon as it is drawn, and `onDone` takes
 * it away once the print window closes. For papers made on the spot (login cards); PrintButton prints the page itself.
 */
export function PrintSheet({ onDone, children }: { onDone: () => void; children: React.ReactNode }) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const end = () => done.current();
    window.addEventListener("afterprint", end);
    window.print();
    return () => window.removeEventListener("afterprint", end);
  }, []);
  return createPortal(<div className="nb-print-sheet">{children}</div>, document.body);
}

/**
 * A button that prints the page (reports, a certificate, a worksheet). `main` makes it the page's main green button;
 * `onPrint` runs first (to count the use).
 */
export function PrintButton({
  label,
  icon,
  main,
  onPrint,
}: {
  label: string;
  icon: string;
  main?: boolean;
  onPrint?: () => void;
}) {
  return (
    <button
      type="button"
      className={`nb-btn ${main ? "nb-btn-ok" : "nb-btn-soft"} nb-w-auto`}
      onClick={() => {
        onPrint?.();
        window.print();
      }}
    >
      <Icon
        name={icon}
        size={22}
        colours={
          main ? { fill: "color.surface", line: "color.surface" } : undefined
        }
      />{" "}
      {label}
    </button>
  );
}

/** Rows on one page of a long list. */
export const PAGE_SIZE = 20;

/**
 * One page of a long list: the rows to show and what Pagination needs. `key` is what the list is filtered or ordered
 * by: when it changes the list starts again at its first page.
 */
export function usePages<T>(items: T[], key: string, size = PAGE_SIZE) {
  const [at, setAt] = useState({ key, page: 0 });
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = at.key === key ? Math.min(at.page, pages - 1) : 0;
  return {
    rows: items.slice(page * size, page * size + size),
    pager: { page, pages, size, total: items.length, go: (p: number) => setAt({ key, page: p }) },
  };
}

/** The page numbers to draw: the first, the last, and two on each side of the current page, with gaps between. */
function numbers(page: number, pages: number) {
  const out: (number | "gap")[] = [];
  for (let p = 0; p < pages; p++) {
    if (p === 0 || p === pages - 1 || Math.abs(p - page) <= 1) out.push(p);
    else if (out.at(-1) !== "gap") out.push("gap");
  }
  return out;
}

/**
 * Page numbers under a long list, the same everywhere: previous, the numbers, next, and which rows are shown. Nothing
 * is drawn for a list that fits on one page. Moving to a page brings the list's top back into view.
 */
export function Pagination({
  page,
  pages,
  size,
  total,
  go,
  label,
}: {
  page: number;
  pages: number;
  size: number;
  total: number;
  go: (page: number) => void;
  /** What the list is, for the navigation's name ("Pages of People and roles"). */
  label: string;
}) {
  const t = useT();
  const box = useRef<HTMLElement>(null);
  if (pages <= 1) return null;
  const to = (p: number) => {
    go(p);
    const list = box.current?.previousElementSibling;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: "start" });
  };
  return (
    <nav className="nb-pages nb-no-print" aria-label={t("pages.label", { list: label })} ref={box}>
      <span className="nb-pages-shown nb-muted">
        {t("pages.shown", { from: t.num(page * size + 1), to: t.num(Math.min(total, page * size + size)), total: t.num(total) })}
      </span>
      <span className="nb-pages-nums">
        <button type="button" className="nb-pages-btn nb-tr-state" disabled={page === 0} onClick={() => to(page - 1)} aria-label={t("pages.prev")}>
          <Icon name="back" size={18} colours={{ fill: "color.purple.deep", line: "color.purple.deep" }} />
        </button>
        {numbers(page, pages).map((p, i) =>
          p === "gap" ? (
            <span key={`gap${i}`} className="nb-pages-gap" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              className="nb-pages-btn nb-tr-state"
              aria-current={p === page ? "page" : undefined}
              aria-label={t("pages.page", { n: t.num(p + 1) })}
              onClick={() => to(p)}
            >
              {t.num(p + 1)}
            </button>
          ),
        )}
        <button type="button" className="nb-pages-btn nb-tr-state" disabled={page === pages - 1} onClick={() => to(page + 1)} aria-label={t("pages.next")}>
          <Icon name="forward" size={18} colours={{ fill: "color.purple.deep", line: "color.purple.deep" }} />
        </button>
      </span>
    </nav>
  );
}
