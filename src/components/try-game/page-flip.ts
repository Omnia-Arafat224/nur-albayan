import { addFrame, isStill, setSolo } from "./loop";
import { clamp, mix } from "./math";
import { fade, PAINT } from "./paint";

interface Turning {
  L: HTMLElement[][];
  fw: boolean;
  N: number;
  w: number;
  g: HTMLElement;
  t0: number;
  one: boolean;
}

function copyCanvases(from: HTMLElement, to: HTMLElement, resize = false) {
  const copies = to.querySelectorAll("canvas");
  from.querySelectorAll("canvas").forEach((source, i) => {
    const copy = copies[i];
    if (!copy || !source.width || !source.height) return;
    if (resize) {
      copy.width = source.width;
      copy.height = source.height;
    }
    copy.getContext("2d")?.drawImage(source, 0, 0);
  });
}
const shadeOf = (strip: HTMLElement, side: 0 | 1) => strip.children[side]!.lastElementChild as HTMLElement;

/**
 * Turns the pages of the book. A picture of the page is cut into strips, and each strip follows the one before it, so
 * the leaf bends as paper does. The real page changes underneath at the start, and is never covered for long.
 */
export class PageFlip {
  private turnId = 0;
  private turning: Turning | null = null;
  private stopFrame: (() => void) | null = null;

  constructor(
    private readonly sheet: HTMLElement,
    private readonly holder: HTMLElement,
    private readonly paperClass: string,
  ) {}

  /** From tab `a` to tab `i`. `commit` must change the page at once (flushSync). `one` is the phone's single page. */
  turn(a: number, i: number, one: boolean, commit: () => void) {
    if (a === i) return;
    this.stop();
    const sh = this.sheet,
      W = sh.clientWidth,
      H = sh.clientHeight;
    if (isStill() || !W) return commit();
    const fw = i > a,
      N = one ? 1 : Math.min(2, Math.abs(i - a)),
      P = one ? W : W / 2,
      X = one ? W : W / 2,
      K = one ? 8 : 10,
      w = P / K,
      L: HTMLElement[][] = [],
      A = this.shot(),
      pp = document.createElement("div");
    pp.className = this.paperClass;
    const hold = this.cutOut(A, 0, W, W, H);
    this.holder.append(hold);
    const strips = (front: HTMLElement, back: HTMLElement) =>
      Array.from({ length: K }, (_, k) => {
        const el = document.createElement("div");
        el.style.cssText =
          "position:absolute;top:0;transform-style:preserve-3d;will-change:transform;left:" +
          (X - w - 1.5) +
          "px;width:" +
          (w + 1.8) +
          "px;height:" +
          H +
          "px;transform-origin:100% 50%";
        const fc = this.cutOut(front, X - (k + 1) * w - 1.5, w + 1.8, W, H),
          bc = this.cutOut(back, one ? k * w : X + k * w - 0.3, w + 1.8, W, H);
        for (const q of [fc, bc]) {
          Object.assign(q.style, { inset: "0", backfaceVisibility: "hidden" });
          const d = document.createElement("i");
          d.style.cssText = `position:absolute;inset:0;background:${PAINT.shadeDeep};opacity:0`;
          q.append(d);
        }
        bc.style.transform = "rotateY(180deg)";
        el.append(fc, bc);
        return el;
      });
    commit();
    const id = ++this.turnId;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (this.turnId !== id) return;
        const B = this.shot();
        for (let j = 0; j < N; j++) {
          const fst = j === 0,
            lst = j === N - 1;
          L.push(
            fw
              ? strips(fst ? A : pp, one ? pp : lst ? B : pp)
              : strips(lst ? B : pp, one ? pp : fst ? A : pp),
          );
        }
        const box = this.holder;
        box.replaceChildren();
        if (!(one && fw)) {
          const st = one ? hold : this.cutOut(A, fw ? X : 0, P, W, H);
          st.style.left = (fw ? X : 0) + "px";
          box.append(st);
        }
        const g = document.createElement("div");
        g.style.cssText =
          `position:absolute;inset:0;opacity:0;transform:translateZ(.4px);background:linear-gradient(90deg,transparent 4%,${fade(PAINT.shadeDeep, 0.55)} 50%,transparent 96%)`;
        box.append(g);
        L.forEach((l) => box.append(...l));
        this.turning = { L, fw, N, w, g, t0: performance.now(), one };
        setSolo(this.frame);
        this.stopFrame = addFrame(this.frame);
      }),
    );
  }

  stop() {
    this.turnId++;
    this.turning = null;
    this.stopFrame?.();
    this.stopFrame = null;
    this.holder.replaceChildren();
  }

  /** The page as it is now, canvases included, to be printed on the bending leaf. */
  private shot() {
    const copy = this.sheet.cloneNode(true) as HTMLElement;
    copyCanvases(this.sheet, copy, true);
    return copy;
  }

  /** A strip `w` wide from `x`, of a page W by H. */
  private cutOut(page: HTMLElement, x: number, w: number, W: number, H: number) {
    const strip = document.createElement("div"),
      copy = page.cloneNode(true) as HTMLElement;
    copyCanvases(page, copy);
    strip.style.cssText = `position:absolute;top:0;overflow:hidden;width:${w}px;height:${H}px`;
    copy.style.cssText = `position:absolute;inset:auto;top:0;left:${-x}px;width:${W}px;height:${H}px`;
    strip.append(copy);
    return strip;
  }

  private readonly frame = (n: number) => {
    const f = this.turning;
    if (!f) return;
    const D = f.one ? 1000 : 1250,
      S = 170,
      T = n - f.t0;
    let mx = 0;
    f.L.forEach((l, j) => {
      const q = clamp((T - j * S) / D, 0, 1),
        p = q < 0.5 ? 2 * q * q * (1.5 - q) * 1 : 1 - 2 * (1 - q) * (1 - q) * (1.5 - (1 - q)),
        b = Math.sin(Math.PI * p);
      mx = Math.max(mx, b);
      let x = 0,
        z = mix(f.N - j, j + 1, p) * 0.9 + 0.6;
      l.forEach((el, k) => {
        const u = (k + 0.5) / l.length;
        let a = clamp(Math.PI * p + 1.35 * Math.cos(Math.PI * p) * Math.pow(b, 0.55) * (u - 0.3), 0, Math.PI);
        if (!f.fw) a = Math.PI - a;
        el.style.transform =
          "translate3d(" + x.toFixed(2) + "px,0," + z.toFixed(2) + "px) rotateY(" + a.toFixed(4) + "rad)";
        const sn = Math.sin(a);
        shadeOf(el, 0).style.opacity = (0.46 * Math.pow(sn, 1.3)).toFixed(3);
        shadeOf(el, 1).style.opacity = (0.24 * sn * (1 - 0.6 * u)).toFixed(3);
        x -= Math.cos(a) * f.w;
        z += sn * f.w;
      });
    });
    f.g.style.opacity = (mx * 0.6).toFixed(3);
    if (T >= D + (f.N - 1) * S) this.stop();
  };
}
