// Gives the clay pictures of the site (public/clay, drawn on the design canvas) a second, smiling face: the address's
// last part "#ok" shows it, as in public/clay/words. They blink while they wait. A picture that already has its smile
// is left alone. Run: node scripts/clay-smiles.mjs
import fs from "node:fs";

const INK = "#2B2320";
const DIR = "public/clay";
const STYLE = `<style>.m-o{display:none}#ok:target~g .m-i{display:none}#ok:target~g .m-o{display:inline}.blink{transform-box:fill-box;transform-origin:center;animation:b 4.2s infinite}@keyframes b{0%,94%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}@media (prefers-reduced-motion:reduce){.blink{animation:none}}</style>`;
const SMILE = `<path d="M-12.5 1.5 Q-9 -4.5 -5.5 1.5 M5.5 1.5 Q9 -4.5 12.5 1.5" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-6 4 Q0 15 6 4 Z" fill="${INK}"/><path d="M-3.2 9 Q0 11.6 3.2 9 Q0 7.4 -3.2 9Z" fill="#F26D80"/>`;
const n = (x) => +x.toFixed(2);

/** Two eyes and a mouth: the usual face, drawn around its own middle. */
const FACE = /<g>(<circle cx="-9" cy="0"[^>]*\/>(?:<circle[^>]*\/>){3})<\/g>(<path d="M-4 5 Q0 9 4 5"[^>]*\/>)/g;
/** The same face with no group of its own (the parents). */
const BARE = /(<circle cx="-9" cy="0"[^>]*\/>(?:<circle[^>]*\/>){3})(<path d="M-4\.5 6[^>]*\/>)?/g;
/** An animal seen from the side: one eye and its light. */
const EYE = new RegExp(`<circle cx="([\\d.]+)" cy="([\\d.]+)" r="([\\d.]+)" fill="${INK}"/>(<circle cx="[\\d.]+" cy="[\\d.]+" r="[\\d.]+" fill="#FFFFFF"/>)?`, "g");

const two = (_, eyes, mouth = "") => `<g class="m-i"><g class="blink">${eyes}</g>${mouth}</g><g class="m-o">${SMILE}</g>`;
const one = (all, cx, cy, r0) => {
  const [x, y, r] = [+cx, +cy, Math.max(+r0, 2)];
  const arc = `<path d="M${n(x - r)} ${n(y + 0.6)} Q${x} ${n(y - r * 1.7)} ${n(x + r)} ${n(y + 0.6)}" stroke="${INK}" stroke-width="${n(Math.max(1.6, r * 0.75))}" fill="none" stroke-linecap="round"/>`;
  return `<g class="m-i"><g class="blink">${all}</g></g><g class="m-o">${arc}</g>`;
};

let made = 0;
for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith(".svg"))) {
  const was = fs.readFileSync(`${DIR}/${file}`, "utf8");
  if (was.includes('class="m-o"')) continue;
  // The teacher was saved with all three faces drawn over one another: only the waiting one stays.
  const base = was.replace(/<g><path d="M-12\.5 1\.5.*?<\/g><\/g><g><circle cx="-9" cy="1".*?<\/g>/, "");
  let now = base.replace(FACE, two);
  if (now === base) now = base.replace(BARE, two);
  if (now === base) now = base.replace(EYE, one);
  if (now === base) continue;
  fs.writeFileSync(`${DIR}/${file}`, now.replace(/(<svg[^>]*>)/, `$1${STYLE}<g id="ok"/>`));
  made++;
  console.log(file);
}
console.log(`${made} pictures smile`);
