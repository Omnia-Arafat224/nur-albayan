/** What moves in the open book: one clock for all of it, the pointer, and whether the reader asked for less motion. */

let calm: MediaQueryList | null = null;

/** True when nothing should move: the device asks for it, or the reader's own settings do. Read on every frame. */
export const isStill = () =>
  document.documentElement.dataset.motion === "less" ||
  (calm ??= matchMedia("(prefers-reduced-motion: reduce)")).matches;

/** Where the pointer is: the boat follows it. */
export const pointer = { x: 0, y: 0 };

export type Frame = (now: number, dt: number) => void;

const subscribers = new Set<Frame>();
let raf = 0;
let last = 0;
let solo: Frame | null = null;

function run(now: number) {
  raf = requestAnimationFrame(run);
  const dt = Math.min(0.12, (now - (last || now)) / 1000);
  last = now;
  for (const frame of [...subscribers]) if ((!solo || frame === solo) && subscribers.has(frame)) frame(now, dt);
}

export function addFrame(frame: Frame) {
  subscribers.add(frame);
  if (!raf) {
    last = 0;
    raf = requestAnimationFrame(run);
  }
  return () => {
    subscribers.delete(frame);
    if (solo === frame) solo = null;
    if (!subscribers.size) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

/** Gives one heavy moment (a page turning) all of the frame budget. */
export function setSolo(frame: Frame | null) {
  solo = frame;
}

/** Anything drawn over time: told when its box changes size, and asked for frames while it is on screen. */
export interface Engine {
  frame: Frame;
  resize(): void;
}

/** Runs an engine only while `box` is near the screen, and returns the function that ends it. */
export function runEngine(box: Element, engine: Engine) {
  let stop: (() => void) | null = null;
  const frame: Frame = (now, dt) => engine.frame(now, dt);
  const seen = new IntersectionObserver(
    (entries) => {
      const visible = entries.at(-1)?.isIntersecting ?? false;
      if (visible) stop ??= addFrame(frame);
      else {
        stop?.();
        stop = null;
      }
    },
    { rootMargin: "120px" },
  );
  seen.observe(box);
  const sized = new ResizeObserver(() => engine.resize());
  sized.observe(box);
  return () => {
    stop?.();
    seen.disconnect();
    sized.disconnect();
  };
}
