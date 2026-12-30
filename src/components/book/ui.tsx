import Link from "@/components/app/link";
import { Icon } from "./icon";
import { tokenVar } from "./word";

/**
 * The redesign's shared pieces (see docs/design-system.md §12). Each is drawn here and only here, so its look changes
 * in one place; tests/shared-ui.test.ts fails when a screen draws one by hand. Styles are the nb-* classes in
 * src/app/book.css, on theme variables only.
 */

export type ButtonKind = "primary" | "yellow" | "soft" | "danger" | "quiet" | "ok";

/** The arrows and the printer are white in the set (for the green button); on other kinds they take the kind's text colour. */
const ARROW_INK: Record<ButtonKind, string> = {
  primary: "color.action.ink",
  yellow: "color.highlight.ink",
  soft: "color.purple.deep",
  danger: "color.danger",
  quiet: "color.purple.deep",
  ok: "color.surface",
};
/** One-colour drawings that take the button's text colour; a button that is off keeps its icon's own colours. */
const INKED = new Set(["forward", "back", "print", "play"]);
export const arrowIn = (token: string) => ({ fill: token, line: token });

/**
 * A button or a link drawn as one. `kind` is its weight on the page: purple `primary` for the page's main action,
 * `yellow` for the one big call (start, open the cards), `soft` for the rest, `danger` for what deletes or ends,
 * `quiet` for text-only, `ok` for the green "right" of grading.
 *
 * An icon named "forward" (next, start, open) goes after the text, every other icon before it, so the arrow points
 * where the action leads in both reading directions: left in Arabic, right in English ("back" the other way).
 */
export function Button({
  kind = "soft",
  icon,
  href,
  children,
  className,
  ...rest
}: {
  kind?: ButtonKind;
  icon?: string;
  href?: string;
  children: React.ReactNode;
  className?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">) {
  const cls = `nb-btn nb-btn-${kind} nb-tr-press${className ? ` ${className}` : ""}`;
  const mark = icon ? (
    <Icon name={icon} size={20} colours={INKED.has(icon) && !rest.disabled ? arrowIn(ARROW_INK[kind]) : undefined} />
  ) : null;
  const after = icon === "forward";
  const inner = (
    <>
      {!after && mark}
      <span>{children}</span>
      {after && mark}
    </>
  );
  if (href)
    return (
      <Link href={href} className={cls} aria-label={rest["aria-label"]}>
        {inner}
      </Link>
    );
  return (
    <button type="button" className={cls} {...rest}>
      {inner}
    </button>
  );
}

/** A card with a title row: an icon tile, the section's heading and a short intro, then its content. */
export function Panel({
  title,
  intro,
  icon,
  side,
  headId,
  className,
  children,
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  icon?: string;
  /** Something on the far side of the title row: a count, a button. */
  side?: React.ReactNode;
  headId?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={`nb-card${className ? ` ${className}` : ""}`} aria-labelledby={headId}>
      <div className="nb-panel-head">
        {icon && (
          <span className="nb-panel-icon" aria-hidden="true">
            <Icon name={icon} size={24} />
          </span>
        )}
        <div className="nb-panel-text">
          <h2 className="nb-h2" id={headId}>
            {title}
          </h2>
          {intro != null && <p className="nb-muted">{intro}</p>}
        </div>
        {side}
      </div>
      {children}
    </section>
  );
}

/** One setting: its name and a hint on one side, its control (Switch, Seg, Stepper…) on the other. */
export function SettingRow({
  name,
  hint,
  labelId,
  children,
}: {
  name: React.ReactNode;
  hint?: React.ReactNode;
  /** Give the control aria-labelledby={labelId} when it has no name of its own. */
  labelId?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="nb-set-row">
      <div className="nb-set-row-text">
        <span className="nb-set-row-name" id={labelId}>
          {name}
        </span>
        {hint != null && <span className="nb-set-row-hint">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

/** A toggle chip (a game to hide, a tool to show, a filter). Chosen is filled and ticked, never colour alone. */
export function Chip({
  pressed,
  onChange,
  icon,
  children,
}: {
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  icon?: string;
  children: React.ReactNode;
}) {
  return (
    <button type="button" className="nb-chip nb-tr-state" aria-pressed={pressed} onClick={() => onChange(!pressed)}>
      {icon && <Icon name={icon} size={18} />}
      <span>{children}</span>
    </button>
  );
}

/** A quiet note under a section: what a choice does, who sees it. */
export function Note({ icon = "bulb", children }: { icon?: string; children: React.ReactNode }) {
  return (
    <p className="nb-info">
      <Icon name={icon} size={20} />
      <span>{children}</span>
    </p>
  );
}

/** A link to another screen as a card: an icon tile, a title and hint, and an arrow toward where it leads. */
export function LinkCard({
  href,
  icon,
  title,
  hint,
  tint,
}: {
  href: string;
  icon: string;
  title: React.ReactNode;
  hint?: React.ReactNode;
  /** A token key for the icon tile, e.g. "color.pill.yellow.fill". */
  tint?: string;
}) {
  return (
    <Link href={href} className="nb-link-card nb-tr-press">
      <span
        className="nb-link-card-icon"
        aria-hidden="true"
        style={tint ? ({ "--fill": tokenVar(tint) } as React.CSSProperties) : undefined}
      >
        <Icon name={icon} size={24} />
      </span>
      <span className="nb-link-card-text">
        <span className="nb-link-card-title">{title}</span>
        {hint != null && <span className="nb-link-card-hint">{hint}</span>}
      </span>
      <span className="nb-link-card-go" aria-hidden="true">
        <Icon name="forward" size={20} colours={arrowIn("color.purple.deep")} />
      </span>
    </Link>
  );
}
