"use client";

/**
 * Google's own sign-in script, shared by its "Continue as …" window (`GoogleOneTap`) and its button (`SocialSignIn`).
 * Both sign in from this site's address, so Google names this site to the visitor; the redirect through Supabase
 * (/api/v1/auth/oauth) names Supabase's address instead, and is kept for when the script cannot load.
 */

/** The site's Google client id (public). Without it, the redirect is the only way. */
export const GOOGLE_CLIENT = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT = "https://accounts.google.com/gsi/client";

type GoogleId = {
  initialize: (o: Record<string, unknown>) => void;
  prompt: () => void;
  cancel: () => void;
  renderButton: (box: HTMLElement, o: Record<string, unknown>) => void;
};
type WithGoogle = Window & { google?: { accounts?: { id?: GoogleId } } };

/** Who asked last: Google keeps one callback for the page, so its answer goes to the part that was pressed. */
export type Asked = {
  locale: string;
  /** The door that is open, if any: a new account is then a student's or a parent's (see `ensureAccount`). */
  as?: string | null;
  done: (answer: { roleKey: string | null } | null) => void;
};
let asked: Asked | null = null;
export const askGoogle = (a: Asked) => {
  asked = a;
};

/** A random nonce, and the SHA-256 (hex) of it that Google signs into the token. */
async function makeNonce() {
  const hexOf = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  const raw = hexOf(crypto.getRandomValues(new Uint8Array(24)));
  return { raw, hex: hexOf(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)))) };
}

async function start(): Promise<GoogleId | null> {
  const ready = () => (window as WithGoogle).google?.accounts?.id ?? null;
  const [nonce] = await Promise.all([
    makeNonce(),
    ready() ??
      new Promise<void>((done, failed) => {
        const s = document.createElement("script");
        s.src = SCRIPT;
        s.async = true;
        s.onload = () => done();
        s.onerror = () => failed(new Error("Google's script did not load"));
        document.head.appendChild(s);
      }),
  ]);
  const api = ready();
  api?.initialize({
    client_id: GOOGLE_CLIENT,
    nonce: nonce.hex,
    context: "signin",
    cancel_on_tap_outside: true,
    use_fedcm_for_prompt: true,
    itp_support: true,
    callback: async ({ credential }: { credential?: string }) => {
      const to = asked;
      if (!credential || !to) return;
      const r = await fetch("/api/v1/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential, nonce: nonce.raw, locale: to.locale, as: to.as ?? null }),
      }).catch(() => null);
      to.done(r?.ok ? ((await r.json()) as { roleKey: string | null }) : null);
    },
  });
  return api;
}

let loading: Promise<GoogleId | null> | null = null;
/** The script, loaded and set up once for the whole visit; null when it cannot be had (and asked for anew next time). */
export const loadGoogle = () =>
  (loading ??= start().catch(() => {
    loading = null;
    return null;
  }));
