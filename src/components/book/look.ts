import { useSyncExternalStore } from "react";

const looks = new Set<() => void>();
let lookWatch: MutationObserver | null = null;

/**
 * The look the page is in now ("light" or "dark"), for what is drawn with the theme's colours worked out (a word, a
 * tool's cursor) and so must be drawn again when the look changes. One observer for the whole page.
 */
export const useLook = () =>
  useSyncExternalStore(
    (changed) => {
      looks.add(changed);
      if (!lookWatch) {
        lookWatch = new MutationObserver(() => looks.forEach((f) => f()));
        lookWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      }
      return () => {
        looks.delete(changed);
        if (looks.size) return;
        lookWatch?.disconnect();
        lookWatch = null;
      };
    },
    () => document.documentElement.dataset.theme ?? "light",
    () => "light",
  );
