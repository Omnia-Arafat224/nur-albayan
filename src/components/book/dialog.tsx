"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useT } from "@/components/app/app-data";

import { Icon } from "./icon";

/**
 * A small centred window over the page (the shortcuts sheet's look): a title with an icon, any content,
 * then its buttons. Escape or a tap outside closes it; focus moves into it and goes back afterwards, and
 * Tab stays inside. While it is open the page's keyboard shortcuts pause (data-nb-modal).
 */
export function Dialog({
  title,
  icon,
  tone,
  onClose,
  children,
  actions,
  large,
  list,
  closeKey,
  art,
  back: goBack,
  wide,
}: {
  title: string;
  icon?: string;
  tone?: string;
  onClose: () => void;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** A wide window (a picture to look at) instead of the small one. */
  large?: boolean;
  /** A medium window for a long list read top to bottom (the shortcuts sheet), its text aligned to the start. */
  list?: boolean;
  /** A picture above the title (the entry windows). */
  art?: React.ReactNode;
  /** One step back, in windows that follow one another: a button in the corner across from the close button. */
  back?: () => void;
  /** Room for a few choices side by side. */
  wide?: boolean;
  /** One more key that closes it besides Escape ("?" toggles the shortcuts sheet). */
  closeKey?: string;
}) {
  const t = useT();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  // What had the focus before the window, noted before a field inside takes it.
  const [back] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement)));
  useEffect(() => {
    // A field that asked for the focus (autoFocus) keeps it.
    if (!box.current?.contains(document.activeElement))
      box.current?.querySelector<HTMLElement>("button:not(:disabled), a[href]")?.focus();
    return () => back?.focus?.();
  }, [back]);
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" || (closeKey && e.key === closeKey)) {
      e.preventDefault();
      onClose();
    }
    if (e.key !== "Tab" || !box.current) return;
    const all = [
      ...box.current.querySelectorAll<HTMLElement>(
        "button:not(:disabled), a[href], input:not([tabindex='-1']), textarea, select, [tabindex='0']",
      ),
    ];
    const first = all[0];
    const last = all.at(-1);
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };
  return createPortal(
    <div className="nb-overlay" data-nb-modal="" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        className={`nb-card nb-dialog ${large ? "nb-dialog-large" : wide ? "nb-dialog-wide" : list ? "nb-dialog-list" : "nb-dialog-small"} nb-anim-pop`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        onKeyDown={keys}
      >
        {art}
        <h2 className="nb-h2 nb-dialog-title" id={id}>
          {icon && <Icon name={icon} size={34} tone={tone} />}
          {title}
        </h2>
        {children}
        {actions && <div className="nb-dialog-actions">{actions}</div>}
        {goBack && (
          <button type="button" className="nb-dialog-x nb-dialog-back" aria-label={t("entry.back")} title={t("entry.back")} onClick={goBack}>
            <Icon name="back" size={20} colours={{ fill: "color.purple.deep", line: "color.purple.deep" }} />
          </button>
        )}
        {/* Last in the order (focus first lands on the window's own buttons), drawn in the top corner. */}
        <button
          type="button"
          className="nb-dialog-x"
          aria-label={t("keys.close")}
          title={t("keys.close")}
          onClick={onClose}
        >
          <Icon name="cross" size={20} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
