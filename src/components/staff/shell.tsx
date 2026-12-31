"use client";

import Link from "@/components/app/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { Icon, ON_ACTION_LINE } from "@/components/book/icon";
import { Header, HelpMenu } from "@/components/app/header";
import { LangSwitch } from "@/components/app/lang-switch";

/** Menu entries name message keys, so the server can pass them without translating. */
export type NavEntry =
  | { group: string }
  | { line: true }
  | {
      path: string;
      label: string;
      icon: string;
      /** Other pages reached from this one, under the same entry. */
      also?: string[];
      /** How many things wait there. */
      count?: number;
    };

/**
 * The teacher's and admin's areas: the site's one header (the dashboard is a tab of it, beside the book), then the
 * side menu and the page. On a phone the menu folds behind a "Menu" button in the header (the Teacher.m and Admin.m
 * boards), and folds again on picking a page.
 */
export function StaffShell({
  viewer,
  nav,
  children,
}: {
  viewer: { displayName: string; roleKey: string; avatar?: string | null };
  nav: NavEntry[];
  children: React.ReactNode;
}) {
  const { locale } = useApp();
  const t = useT();
  const path = usePathname();
  const rest = path.replace(new RegExp(`^/${locale.code}`), "");
  const links = nav.filter((n): n is Extract<NavEntry, { path: string }> => "path" in n);
  const under = (p: string) => rest === p || rest.startsWith(`${p}/`);
  const current = links
    .filter((n) => under(n.path) || n.also?.some(under))
    .sort((a, b) => b.path.length - a.path.length)[0];
  const menu = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);
  // A page picked from the menu folds it again (state adjusted while rendering, not in an effect).
  if (openedAt !== path) {
    setOpenedAt(path);
    setOpen(false);
  }
  const toggle = useRef<HTMLButtonElement>(null);
  // Esc folds the open menu and gives the focus back to its button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => {
    menu.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [current?.path]);

  return (
    <div className="nb-frame">
      <Header
        viewer={viewer}
        menu={
          <button
            type="button"
            ref={toggle}
            className="nb-menu-toggle nb-tr-press"
            aria-expanded={open}
            aria-controls="nb-staff-menu"
            aria-label={t("cards.menu")}
            title={t("cards.menu")}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="nb-menu-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </button>
        }
      />
      {/* The menu stands outside <main>, so "skip to content" lands on the page itself and not on the menu. */}
      <div className="nb-page nb-staff-page">
        <div className="nb-dash">
          <nav
            id="nb-staff-menu"
            className="nb-sidenav"
            data-open={open ? "" : undefined}
            aria-label={t("staff.menu")}
            ref={menu}
          >
            {nav.map((n, i) =>
              "line" in n ? (
                <hr key={i} className="nb-sidenav-line" />
              ) : "group" in n ? (
                <span key={i} className="group">
                  {t(n.group)}
                </span>
              ) : (
                <Link
                  key={n.path}
                  href={t.href(n.path)}
                  aria-current={n === current ? "page" : undefined}
                  className="nb-tr-state"
                >
                  <Icon
                    name={n.icon}
                    size={24}
                    tone={n === current ? undefined : "gray"}
                    colours={n === current ? ON_ACTION_LINE : undefined}
                  />
                  {t(n.label)}
                  {n.count ? (
                    <span className="nb-nav-count">
                      <span className="nb-sr-only">{t("a11y.sep")}</span>
                      {t.num(n.count)}
                    </span>
                  ) : null}
                </Link>
              ),
            )}
            {/* On a phone the language and the help live here: the header keeps only what a teacher presses often. */}
            <div className="nb-sidenav-extra">
              <LangSwitch className="nb-tr-state" />
              <HelpMenu />
            </div>
          </nav>
          <main className="nb-col-main">{children}</main>
        </div>
      </div>
    </div>
  );
}
