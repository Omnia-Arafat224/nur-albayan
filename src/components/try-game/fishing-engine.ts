import { isStill, pointer, type Engine } from "./loop";
import { clamp, mix, pixelRatio, smooth } from "./math";
import { fade, PAINT } from "./paint";

interface Sea {
  bx: number;
  hx: number;
  hy: number;
  got: number;
  /** The fish being caught. */
  c: { i: number; t: number; ok: boolean; from: [number, number]; done?: boolean; sp?: boolean; k?: number } | null;
  bub: [number, number, number][];
  rip: [number, number][];
  f: { x: number; y: number; d: number; v: number; b: number }[];
}
export interface Catch {
  target: number;
  event: "caught" | "missed";
}

/** A fish's box, and how far outside it a press still counts: they are small and never still. */
const FISH_W = 124;
const FISH_H = 60;
const REACH = 10;

/** The fishing game: a boat that follows the pointer, five word-fish, and a hook that goes to the one you press. */
export class FishingEngine implements Engine {
  target = 0;
  /** The fish under the pointer: it slows down. */
  over = -1;
  private sea: Sea | null = null;
  private readonly fish: HTMLElement[];

  constructor(
    private readonly box: HTMLElement,
    private readonly canvas: HTMLCanvasElement,
    private readonly tell: (event: Catch) => void,
  ) {
    this.fish = [...box.querySelectorAll<HTMLElement>("[data-fish]")];
  }

  resize() {
    if (isStill()) this.frame(performance.now(), 0);
  }

  cast(i: number) {
    const g = this.sea;
    // While the hook comes back from a miss it may already go to another fish.
    if (g && (!g.c || g.c.done)) g.c = { i, t: 0, ok: i === this.target, from: [g.hx, g.hy] };
  }

  /**
   * The fish at a point of the sea, or -1. Worked out from where the fish are, not from what the browser finds there:
   * in the tilted book it can take the sea for being in front of the lower fish.
   */
  at(x: number, y: number) {
    let best = -1,
      least = Infinity;
    this.sea?.f.forEach((f, i) => {
      const dx = Math.abs(x - f.x - FISH_W / 2),
        dy = Math.abs(y - f.y - FISH_H / 2);
      if (dx > FISH_W / 2 + REACH || dy > FISH_H / 2 + REACH) return;
      const far = Math.hypot(dx / FISH_W, dy / FISH_H);
      if (far < least) [best, least] = [i, far];
    });
    return best;
  }

  private start(W: number, T: number): Sea {
    const f = [0.62, 0.1, 0.74, 0.3, 0.48].map((at, i) => ({
      x: W * at - 50,
      y: -FISH_H * 9,
      d: i % 2 ? -1 : 1,
      v: 26 + ((i * 7) % 17),
      b: 0,
    }));
    return { bx: W * 0.5, hx: 0, hy: T + 14, c: null, bub: [], rip: [], got: 0, f };
  }

  frame(n: number, step: number) {
    let dt = Math.min(50, step * 1000);
    const cv = this.canvas,
      W = cv.clientWidth,
      H = cv.clientHeight;
    if (!W) return;
    const T = 138,
      t = isStill() ? 1 : n / 1000,
      fs = this.fish;
    const g = (this.sea ??= this.start(W, T));
    const c = g.c,
      // The lowest fish swims clear of the folded corner that turns the page.
      lane = (i: number) => T + 8 + i * ((H - T - 130) / 4);
    if (isStill()) dt = c ? 2000 : 0;
    // The boat follows the pointer, and the hook hangs from it.
    const r = this.box.getBoundingClientRect(),
      mx = ((pointer.x - r.left) / r.width) * W,
      near = pointer.y > r.top && pointer.y < r.bottom && mx > 0 && mx < W;
    const cf = c ? g.f[c.i]! : null;
    const want = cf
      ? cf.x + (cf.d > 0 ? 112 : 12) - 52
      : near
        ? mx - 52
        : W * 0.5 + Math.sin(t * 0.3) * W * 0.22;
    if (!c || c.t < 500) g.bx = mix(g.bx, clamp(want, 46, W - 60), 1 - Math.pow(0.9965, dt));
    const by = T - 4 + Math.sin(t * 1.5) * 3,
      tx = g.bx + 52,
      ty = by - 62;
    if (c && cf) {
      c.t += dt;
      const mxx = cf.x + (cf.d > 0 ? 114 : 10),
        my = lane(c.i) + 30;
      if (c.t < 520) {
        const k = smooth(c.t / 520);
        g.hx = mix(c.from[0], mxx, k);
        g.hy = mix(c.from[1], my, k);
      } else if (!c.ok) {
        if (!c.done) {
          c.done = true;
          cf.b = 1;
          this.tell({ target: this.target, event: "missed" });
          for (let i = 0; i < 7; i++) g.bub.push([mxx + i * 3 - 9, my, 2 + (i % 3)]);
        }
        g.hx = mix(g.hx, tx, 0.12);
        g.hy = mix(g.hy, T + 14, 0.1);
        if (c.t > 1000) g.c = null;
      } else if (c.t < 1250) {
        const k = smooth((c.t - 520) / 730);
        g.hx = mix(mxx, tx, k);
        g.hy = mix(my, T - 34, k);
        if (g.hy < T && !c.sp) {
          c.sp = true;
          g.rip.push([g.hx, 0]);
        }
      } else {
        c.k = Math.min(1, (c.t - 1250) / 420);
        if (c.k >= 1) {
          g.got++;
          const o = this.target;
          let w;
          do w = Math.floor(Math.random() * 5);
          while (w === o);
          if (!isStill()) {
            cf.d = -cf.d;
            cf.x = cf.d > 0 ? -140 : W + 16;
          }
          g.hy = T + 14;
          g.c = null;
          this.target = w;
          this.tell({ target: w, event: "caught" });
        }
      }
    } else {
      g.hx = tx + Math.sin(t * 1.2) * 4;
      g.hy = T + 14 + Math.sin(t * 1.7) * 3;
    }
    // The fish.
    fs.forEach((el, i) => {
      const f = g.f[i]!,
        me = c && c.i === i;
      let x = f.x,
        y = lane(i) + Math.sin(t * 1.4 + i * 1.7) * 5,
        rot = Math.sin(t * 1.4 + i * 1.7 + 1) * 3,
        k = 1;
      if (me && c.ok && c.t >= 520) {
        x = g.hx - (f.d > 0 ? 114 : 10);
        y = g.hy - 30;
        const q = clamp((c.t - 520) / 500, 0, 1);
        rot = (f.d > 0 ? -58 : 58) * q + Math.sin(c.t / 45) * 6;
        if (c.k) {
          x = mix(x, g.bx - 62, c.k);
          y = mix(y, by - 40, c.k) - Math.sin(c.k * 3.14) * 34;
          k = 1 - c.k * 0.75;
        }
      } else if (!(me && c.t < 520)) {
        const slow = !isStill() && (i === this.over || el.matches(":focus-visible")) ? 0.12 : 1;
        f.x += (f.d * f.v * (slow + f.b * 9) * dt) / 1000;
        f.b *= Math.pow(0.997, dt);
        if (isStill() && !c) {
          // Still.
        } else if (f.d > 0 && f.x > W + 16) f.x = -136;
        else if (f.d < 0 && f.x < -136) f.x = W + 16;
      }
      f.y = y;
      el.toggleAttribute("data-over", i === this.over);
      el.style.transformOrigin = f.d > 0 ? "92% 50%" : "8% 50%";
      el.style.transform =
        "translate(" +
        x.toFixed(1) +
        "px," +
        y.toFixed(1) +
        "px) rotate(" +
        rot.toFixed(1) +
        "deg) scale(" +
        k.toFixed(2) +
        ")";
      (el.firstElementChild as SVGElement).style.transform = f.d < 0 ? "scaleX(-1)" : "";
      if (!isStill() && Math.random() < 0.004)
        g.bub.push([f.x + (f.d > 0 ? 116 : 6), y + 24, 2 + Math.random() * 3]);
    });
    // The sea.
    const d = pixelRatio();
    if (cv.width !== Math.round(W * d)) {
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
    }
    const o = cv.getContext("2d")!;
    o.setTransform(d, 0, 0, d, 0, 0);
    o.clearRect(0, 0, W, H);
    const wave = (y: number, a: number, l: number, s: number, col: string | CanvasGradient) => {
      o.fillStyle = col;
      o.beginPath();
      o.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) o.lineTo(x, y + Math.sin(x / l + t * s) * a);
      o.lineTo(W + 8, H);
      o.fill();
    };
    o.fillStyle = PAINT.sun;
    o.beginPath();
    o.arc(W * 0.16, 98, 24, 0, 7);
    o.fill();
    o.fillStyle = fade(PAINT.white, 0.85);
    for (const q of [
      [0.3, 88, 1],
      [0.82, 80, 0.8],
    ] as const) {
      const x = ((q[0] * W + t * 5) % (W + 120)) - 40;
      o.beginPath();
      o.arc(x, q[1], 13 * q[2], 0, 7);
      o.arc(x + 17 * q[2], q[1] - 6, 16 * q[2], 0, 7);
      o.arc(x + 36 * q[2], q[1], 12 * q[2], 0, 7);
      o.fill();
    }
    wave(T - 6, 4, 34, 1, PAINT.seaFar);
    // The boat.
    o.save();
    o.translate(g.bx, by);
    o.rotate(Math.sin(t * 1.5 + 1) * 0.035);
    o.strokeStyle = PAINT.woodDark;
    o.lineWidth = 4;
    o.lineCap = "round";
    o.beginPath();
    o.moveTo(14, -8);
    o.quadraticCurveTo(30, -58, 52, -62);
    o.stroke();
    for (let i = 0; i < Math.min(g.got, 4); i++) {
      o.fillStyle = [PAINT.fishYellow, PAINT.fishPink, PAINT.fishMint, PAINT.fishLilac][i]!;
      o.beginPath();
      o.ellipse(-24 + i * 9, -16 - (i % 2) * 3, 6, 11, i * 0.5 - 0.7, 0, 7);
      o.fill();
    }
    o.fillStyle = PAINT.red;
    o.beginPath();
    o.moveTo(-50, -14);
    o.lineTo(44, -14);
    o.quadraticCurveTo(36, 16, 18, 17);
    o.lineTo(-26, 17);
    o.quadraticCurveTo(-44, 14, -50, -14);
    o.fill();
    o.fillStyle = PAINT.score;
    o.fillRect(-51, -17, 97, 6);
    o.restore();
    const G = o.createLinearGradient(0, T, 0, H);
    G.addColorStop(0, fade(PAINT.seaTop, 0.93));
    G.addColorStop(1, PAINT.seaDeep);
    wave(T, 5, 42, -1.3, G);
    o.fillStyle = fade(PAINT.white, 0.09);
    for (let i = 0; i < 4; i++) {
      const x = W * (0.14 + i * 0.25) + Math.sin(t * 0.4 + i) * 16;
      o.beginPath();
      o.moveTo(x, T + 6);
      o.lineTo(x + 30, T + 6);
      o.lineTo(x - 24, H);
      o.lineTo(x - 90, H);
      o.fill();
    }
    wave(H - 24, 5, 60, 0, PAINT.sand);
    o.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const x = W * (0.05 + i * 0.155),
        h = 26 + ((i * 13) % 22);
      o.strokeStyle = i % 2 ? PAINT.teal : PAINT.tealDark;
      o.lineWidth = 7;
      o.beginPath();
      o.moveTo(x, H - 10);
      o.quadraticCurveTo(x + 8, H - 10 - h / 2, x + Math.sin(t * 1.3 + i) * 9, H - 12 - h);
      o.stroke();
    }
    g.bub = g.bub.filter((b) => b[1] > T + 6).slice(-40);
    o.strokeStyle = fade(PAINT.white, 0.8);
    o.lineWidth = 1.5;
    for (const b of g.bub) {
      b[1] -= dt * 0.05;
      o.beginPath();
      o.arc(b[0] + Math.sin(b[1] / 14) * 3, b[1], b[2], 0, 7);
      o.stroke();
    }
    g.rip = g.rip.filter((q) => (q[1] += dt / 700) < 1);
    for (const q of g.rip) {
      o.strokeStyle = fade(PAINT.white, 1 - q[1]);
      o.lineWidth = 3;
      o.beginPath();
      o.ellipse(q[0], T, 10 + q[1] * 48, 3 + q[1] * 8, 0, 0, 7);
      o.stroke();
      o.fillStyle = fade(PAINT.white, 1 - q[1]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 7 - 0.5) * 2;
        o.beginPath();
        o.arc(q[0] + a * 46 * q[1], T - Math.sin(q[1] * 3.14) * (44 - Math.abs(a) * 24), 3.5, 0, 7);
        o.fill();
      }
    }
    o.strokeStyle = PAINT.inkSoft;
    o.lineWidth = 1.6;
    o.beginPath();
    o.moveTo(tx, ty);
    o.quadraticCurveTo((tx + g.hx) / 2 + 3, (ty + g.hy) / 2, g.hx, g.hy - 12);
    o.stroke();
    o.strokeStyle = PAINT.white;
    o.lineWidth = 3;
    o.beginPath();
    o.moveTo(g.hx, g.hy - 12);
    o.lineTo(g.hx, g.hy);
    o.arc(g.hx - 6, g.hy, 6, 0, 3.3);
    o.stroke();
  }
}
