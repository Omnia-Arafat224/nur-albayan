"use client";

import { useSyncExternalStore } from "react";

import { useApp, useNumbering } from "@/components/app/app-data";
import { localDay } from "@/modules/homework/shared";

const noop = () => () => {};
const DAY = 86_400_000;

/**
 * How long ago something was, in the viewer's own days: "today", "yesterday", "3 days ago" and, with `hours`, "2 hours
 * ago" on the same day. Empty until the browser says what day it is there (the server may be in another time zone).
 */
export function useAgo() {
  const { locale } = useApp();
  const nu = useNumbering();
  const today = useSyncExternalStore(noop, localDay, () => null);
  const relative = new Intl.RelativeTimeFormat(`${locale.code}-u-nu-${nu}`, { numeric: "auto" });
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { day: "numeric", month: "short" });
  /** Whole days between that moment's day and today. */
  const days = (iso: string) =>
    today === null ? 0 : Math.round((Date.parse(today) - Date.parse(localDay(new Date(iso)))) / DAY);
  const ago = (iso: string, hours = false) => {
    if (today === null) return "";
    const n = days(iso);
    if (n > 30) return date.format(new Date(iso));
    if (n > 0 || !hours) return relative.format(-Math.max(0, n), "day");
    const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
    return minutes < 60 ? relative.format(-minutes, "minute") : relative.format(-Math.round(minutes / 60), "hour");
  };
  return { ago, days };
}
