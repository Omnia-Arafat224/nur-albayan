import { isStill } from "./loop";

type Options = { duration: number; delay?: number; times?: number[]; ease?: string };
export const EASE_OUT = "cubic-bezier(.2,.8,.2,1)";

/** One movement by the browser itself. Nothing moves for a reader who asked for less motion, and no style is left behind. */
export function play(el: Element | null, frames: PropertyIndexedKeyframes, { duration, delay = 0, times, ease }: Options) {
  if (!el || isStill()) return;
  el.animate(times ? { ...frames, offset: times } : frames, {
    duration: duration * 1000,
    delay: delay * 1000,
    easing: ease ?? "ease",
  });
}

/** Small answers of the games. */
export const shake = (el: Element | null) =>
  play(
    el,
    { transform: ["none", "translateX(10px)", "translateX(-10px)", "translateX(5px)", "none"] },
    { duration: 0.4 },
  );

export const popIn = (el: Element | null) =>
  play(
    el,
    { transform: ["scale(.6) rotate(-6deg)", "scale(1.08) rotate(2deg)", "scale(1) rotate(0deg)"] },
    { duration: 0.52, times: [0, 0.6, 1], ease: EASE_OUT },
  );
