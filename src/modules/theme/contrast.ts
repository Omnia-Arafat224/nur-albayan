/**
 * Contrast as WCAG 2.2 measures it (level AA): 4.5:1 for text, 3:1 for large text (24px, or 19px bold), icons and
 * the edges of controls. One place for the sum, so every check and every corrected colour agrees.
 */
export const AA_TEXT = 4.5;
export const AA_LARGE = 3;

type Rgb = number[];

export const rgbOf = (hex: string): Rgb | null => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const hexOf = (rgb: Rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

export const luminance = ([r, g, b]: Rgb) => {
  const f = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

/** The contrast of two colours, 1 to 21. Null when either is not a plain #rrggbb value. */
export function contrast(a: string, b: string): number | null {
  const x = rgbOf(a);
  const y = rgbOf(b);
  if (!x || !y) return null;
  const [hi, lo] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

/** `share` of colour `a` mixed with `b`, as CSS color-mix(in srgb) does. */
export function mix(a: string, b: string, share: number): string {
  const x = rgbOf(a);
  const y = rgbOf(b);
  return x && y ? hexOf(x.map((c, i) => c * share + y[i] * (1 - share))) : a;
}

/**
 * The colour, mixed step by step with the ink until it reads on `ground` at `least`. The hue stays, so a teaching
 * colour is still recognised. Colours that are not plain hex values, or already read, are left as they are.
 */
export function readableOn(value: string, ground: string, ink: string, least = AA_TEXT): string {
  const now = contrast(value, ground);
  if (now === null || now >= least || !rgbOf(ink)) return value;
  let mixed = value;
  for (let share = 0.95; share >= 0 && (contrast(mixed, ground) ?? least) < least; share -= 0.05)
    mixed = mix(value, ink, share);
  return mixed;
}
