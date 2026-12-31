"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { LiveState, LiveView } from "@/modules/live/shared";

/** How often a screen asks what is on it now; a hidden tab asks less. */
const EVERY_MS = 1500;
const HIDDEN_MS = 6000;

export type LiveLink = {
  /** What the screen shows; null before the first answer. */
  view: LiveView | null;
  /** The lesson is over, or was never opened. */
  over: boolean;
  /** The last ask failed: the screen says so and keeps asking. */
  failed: boolean;
  /** The server's clock now, so every screen counts down alike. */
  now: () => number;
  /** The teacher's change: the whole state as it should be. */
  write: (next: LiveState) => Promise<void>;
  /** A student's answer, cheer or opened cell. */
  send: (body: object) => Promise<boolean>;
  open: (page: number) => Promise<boolean>;
  end: () => Promise<void>;
};

/**
 * One live lesson as this screen sees it. The screen asks the server with the tag of what it has, and is sent
 * something only when that changed; a teacher's change shows on their own screen at once.
 */
export function useLive(room: string): LiveLink {
  const [view, setView] = useState<LiveView | null>(null);
  const [over, setOver] = useState(false);
  const [failed, setFailed] = useState(false);
  const tag = useRef("");
  const skew = useRef(0);
  const url = `/api/v1/live/${room}`;

  const take = useCallback((v: LiveView) => {
    tag.current = v.tag;
    skew.current = v.now - Date.now();
    setView(v);
    setOver(false);
  }, []);

  const ask = useCallback(async () => {
    try {
      const r = await fetch(`${url}?tag=${encodeURIComponent(tag.current)}`, { cache: "no-store" });
      setFailed(!r.ok && r.status !== 404);
      if (r.status === 404) {
        tag.current = "";
        setOver(true);
      } else if (r.status === 200) take((await r.json()) as LiveView);
    } catch {
      setFailed(true);
    }
  }, [url, take]);

  useEffect(() => {
    let stop = false;
    let timer = 0;
    const loop = async () => {
      await ask();
      if (!stop) timer = window.setTimeout(loop, document.hidden ? HIDDEN_MS : EVERY_MS);
    };
    void loop();
    // Coming back to the tab asks at once.
    const back = () => {
      if (document.hidden) return;
      window.clearTimeout(timer);
      void loop();
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      stop = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [ask]);

  const write = useCallback(
    async (next: LiveState) => {
      // Shown at once; the server's answer then puts in its clock and the counts.
      // A question just closed has a score only the server knows: none is shown until it comes, never the old one.
      setView((v) => {
        if (!v) return v;
        const counted = next.race?.done.length === v.state.race?.done.length;
        return { ...v, state: next, board: counted ? v.board : null };
      });
      const r = await fetch(url, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
      }).catch(() => null);
      if (r?.ok) take((await r.json()) as LiveView);
      else if (r?.status === 404) setOver(true);
    },
    [url, take],
  );

  const send = useCallback(
    async (body: object) => {
      const r = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => null);
      if (r?.ok) take((await r.json()) as LiveView);
      return Boolean(r?.ok);
    },
    [url, take],
  );

  const open = useCallback(
    async (page: number) => {
      const r = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ open: { page } }),
      }).catch(() => null);
      if (r?.ok) await ask();
      return Boolean(r?.ok);
    },
    [url, ask],
  );

  const end = useCallback(async () => {
    await fetch(url, { method: "DELETE" }).catch(() => null);
  }, [url]);

  return { view, over, failed, now: () => Date.now() + skew.current, write, send, open, end };
}
