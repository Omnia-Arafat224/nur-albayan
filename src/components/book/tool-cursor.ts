import iconSeed from "../../../seed/icons.json";
import { useMemo } from "react";

import { useLook } from "@/components/book/look";
import { cssVar } from "@/modules/theme/css";
import { iconSet, iconSvg, type IconColours } from "@/modules/theme/icons";

const set = iconSet.parse(iconSeed);

/** The cursor's size in CSS pixels (browsers drop large ones near the window's edge). */
const SIZE = 32;

/**
 * The tools whose icon the mouse becomes: the point of the icon (in its 24-unit box) that does the work, such as the
 * pen's nib, and the parts that take the chosen ink.
 */
const TOOLS: Record<string, { at: [number, number]; inked?: (keyof IconColours)[] }> = {
  pen: { at: [5.2, 18.8], inked: ["fill", "accent"] },
  highlighter: { at: [8, 19.5], inked: ["fill", "accent"] },
  eraser: { at: [8, 18.4] },
  arrow: { at: [5, 19], inked: ["fill", "line"] },
  square: { at: [4.5, 6.5], inked: ["line"] },
  ellipse: { at: [4, 5.5], inked: ["line"] },
  text: { at: [12, 12], inked: ["accent"] },
  "mark-word": { at: [12, 12], inked: ["fill"] },
  curtain: { at: [12, 12] },
  spotlight: { at: [12, 12] },
  select: { at: [9.5, 8.5] },
};

/**
 * The mouse pointer in the shape of the tool in hand, as a CSS `cursor` value: the tool's own icon, in the ink chosen
 * for it. Undefined with no tool (or one with no shape here), which leaves the cursor to the stylesheet. A cursor is a
 * picture apart from the page, so the theme's colours are written into it, again when the look changes.
 */
export function useToolCursor(icon: string | null, ink?: string): string | undefined {
  const look = useLook();
  return useMemo(() => {
    const tool = icon ? TOOLS[icon] : undefined;
    if (!icon || !tool || !look) return undefined;
    const css = getComputedStyle(document.documentElement);
    const svg = iconSvg(set, icon, {
      size: SIZE,
      colours: ink ? Object.fromEntries((tool.inked ?? []).map((part) => [part, ink])) : {},
      halo: "color.surface",
      resolve: (token) => css.getPropertyValue(cssVar(token)).trim(),
    });
    const [x, y] = tool.at.map((v) => Math.round((v * SIZE) / 24));
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, crosshair`;
  }, [icon, ink, look]);
}
