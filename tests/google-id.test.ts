import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Setup = { nonce: string; callback: (a: { credential?: string }) => Promise<void> };

describe("Google's sign-in script", () => {
  let scripts: { onload?: () => void; onerror?: () => void }[];
  const initialize = vi.fn<(o: Setup) => void>();
  beforeEach(() => {
    vi.resetModules();
    initialize.mockClear();
    scripts = [];
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", { createElement: () => ({}), head: { appendChild: (s: object) => scripts.push(s) } });
  });
  afterEach(() => vi.unstubAllGlobals());

  const come = () => {
    (window as unknown as { google: unknown }).google = { accounts: { id: { initialize } } };
    scripts.at(-1)?.onload?.();
  };

  it("is set up once for the window and the button, and answers the one pressed last", async () => {
    const fetch = vi.fn((_url: string, _init: { body: string }) =>
      Promise.resolve({ ok: true, json: () => Promise.resolve({ roleKey: "parent" }) }),
    );
    vi.stubGlobal("fetch", fetch);
    const { askGoogle, loadGoogle } = await import("@/components/app/google-id");
    const both = [loadGoogle(), loadGoogle()];
    come();
    await Promise.all(both);
    expect(scripts).toHaveLength(1);
    expect(initialize).toHaveBeenCalledTimes(1);

    const tap = vi.fn();
    const button = vi.fn();
    askGoogle({ locale: "ar", done: tap });
    askGoogle({ locale: "ar", as: "parent", done: button });
    const { nonce, callback } = initialize.mock.calls[0][0];
    await callback({ credential: "token" });
    expect(tap).not.toHaveBeenCalled();
    expect(button).toHaveBeenCalledWith({ roleKey: "parent" });
    const sent = JSON.parse(fetch.mock.calls[0][1].body);
    expect(sent).toMatchObject({ credential: "token", locale: "ar", as: "parent" });
    // Google gets the hash; only our server gets the nonce itself.
    expect(sent.nonce).not.toBe(nonce);
  });

  it("gives nothing when the script is blocked, and tries again next time", async () => {
    const { loadGoogle } = await import("@/components/app/google-id");
    const first = loadGoogle();
    scripts[0].onerror?.();
    expect(await first).toBeNull();
    const again = loadGoogle();
    come();
    expect(await again).not.toBeNull();
  });
});
