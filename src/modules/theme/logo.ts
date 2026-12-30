import { type IconSet, iconSvg } from "./icons";

/**
 * The app's icon as standalone SVG (Brand board): a purple tile with the book in the paper's cream and the fatha
 * above it, coloured from token values. `maskable` fills the whole square, so launchers can crop it to any shape;
 * `small` draws the book larger in its tile, so it stays readable on a browser tab.
 */
export function logoSvg(
  set: IconSet,
  value: (tokenKey: string) => string,
  opts: { maskable?: boolean; small?: boolean } = {},
) {
  const size = 512;
  const radius = opts.maskable ? 0 : 128;
  const icon = opts.maskable ? 310 : opts.small ? 500 : 390;
  const at = (size - icon) / 2;
  const tile = `<rect width="${size}" height="${size}" rx="${radius}" fill="${value("color.purple.deep")}"/>`;
  const glyph = iconSvg(set, "book", {
    size: icon,
    colours: { fill: "color.purple.deep", line: "color.paper", accent: "color.highlight" },
    resolve: value,
  }).replace("<svg ", `<svg x="${at}" y="${at}" `);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${tile}${glyph}</svg>`;
}
