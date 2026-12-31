"use client";

/**
 * As a page opens, the header, the class timer, the teaching tools, the class's settings and the account sync
 * each want to know about the visitor. They share one request (GET /api/v1/me/boot) instead of sending one each,
 * so a page view takes one connection to the database, not four. A part asked for later than FRESH_MS after that
 * request (a part that mounts on another page), or one the request could not give, asks its own address; parts that ask
 * the same address while an answer is on its way wait for that one answer.
 */
type Part = "me" | "classSettings" | "timer" | "teachTools";

const FRESH_MS = 5000;
let shared: { at: number; boot: Promise<Partial<Record<Part, unknown>> | null> } | null = null;

const asking = new Map<string, Promise<unknown>>();

/** One request for everyone who asks this address while its answer is on the way. */
function together<T>(url: string): Promise<T | null> {
  const going = asking.get(url) as Promise<T | null> | undefined;
  if (going) return going;
  const ask = own<T>(url).finally(() => asking.delete(url));
  asking.set(url, ask);
  return ask;
}

const own = <T>(url: string): Promise<T | null> =>
  fetch(url, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
    .catch(() => null);

/** One part of what the server says about the visitor as the page opens; null when it cannot be had. */
export function opening<T>(part: Part, url: string): Promise<T | null> {
  const now = Date.now();
  if (!shared) shared = { at: now, boot: own("/api/v1/me/boot") };
  else if (now - shared.at > FRESH_MS) return together<T>(url);
  return shared.boot.then((b) => (b && part in b ? (b[part] as T) : together<T>(url)));
}
