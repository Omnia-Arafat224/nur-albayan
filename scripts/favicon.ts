/**
 * Draws src/app/favicon.ico (the browser tab's icon) from the same logo as the install icons, in the light theme's
 * colours. Run it again after a change to the logo or its colours: pnpm tsx scripts/favicon.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

import { iconSet } from "../src/modules/theme/icons";
import { logoSvg } from "../src/modules/theme/logo";

// Next brings its own image library; it is not a package of ours, so it is found from Next's folder.
const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp");

const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const tokens = new Map<string, string>(
  read("seed/theme.book-light.json").tokens.map((t: { key: string; value: string }) => [t.key, t.value]),
);
const value = (key: string) => {
  const v = tokens.get(key);
  if (!v) throw new Error(`No token ${key}`);
  return v;
};
const svg = Buffer.from(logoSvg(iconSet.parse(read("seed/icons.json")), value, { small: true }));

async function main() {
  const sizes = [16, 32, 48];
  const pictures: Buffer[] = await Promise.all(
    sizes.map((s) => sharp(svg, { density: 288 }).resize(s, s).png().toBuffer()),
  );
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let at = head.length;
  sizes.forEach((s, i) => {
    const o = 6 + 16 * i;
    head[o] = s;
    head[o + 1] = s;
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(pictures[i].length, o + 8);
    head.writeUInt32LE(at, o + 12);
    at += pictures[i].length;
  });
  writeFileSync("src/app/favicon.ico", Buffer.concat([head, ...pictures]));
}

void main();
