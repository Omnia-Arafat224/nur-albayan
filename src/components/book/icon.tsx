import iconSeed from "../../../seed/icons.json";
import { iconSet, iconSvg, toneOf, type IconColours } from "@/modules/theme/icons";

const set = iconSet.parse(iconSeed);

/**
 * Arrows that follow the reading direction: "forward" points left in Arabic and right in English, "back" the other
 * way. Each is drawn as its own explicit arrow, chosen by the text direction (:dir()), never a mirrored icon.
 */
const WAYS: Record<string, { rtl: string; ltr: string }> = {
  forward: { rtl: "arrow-left", ltr: "arrow-right" },
  back: { rtl: "arrow-right", ltr: "arrow-left" },
  "sign-out": { rtl: "sign-out-left", ltr: "sign-out-right" },
};

/** Colours for an icon sitting on the purple of a chosen tab or menu item: pale fill, white line. */
export const ON_ACTION: IconColours = { fill: "color.action.soft", line: "color.action.ink", accent: "color.highlight" };

/** The same button behind a picked menu entry or tab: only the icon's outline, so its drawing stays readable small. */
export const ON_ACTION_LINE: IconColours = { ...ON_ACTION, fill: "color.purple.deep" };

/**
 * The colours of an icon on a yellow button: the button stays yellow in the night look too, so its icon takes the
 * button's own dark ink (`color.ink` turns light at night and would vanish).
 */
export const ON_YELLOW: Partial<IconColours> = { fill: "color.highlight.ink", line: "color.highlight.ink" };

/** An icon from the book's set (seed/icons.json). `tone` paints it in a pill palette (sky, peach...). */
export function Icon(props: {
  name: string;
  size?: number;
  tone?: string;
  colours?: IconColours;
  title?: string;
  className?: string;
}) {
  const way = WAYS[props.name];
  if (!way) return <OneIcon {...props} />;
  const cls = (d: string) => `nb-dir-${d}${props.className ? ` ${props.className}` : ""}`;
  return (
    <>
      <OneIcon {...props} name={way.rtl} className={cls("rtl")} />
      <OneIcon {...props} name={way.ltr} className={cls("ltr")} />
    </>
  );
}

function OneIcon({
  name,
  size = 24,
  tone,
  colours,
  title,
  className,
}: {
  name: string;
  size?: number;
  tone?: string;
  colours?: IconColours;
  title?: string;
  className?: string;
}) {
  const c = {
    ...(tone ? toneOf(tone) : {}),
    ...(tone === "gray" ? { accent: "color.pill.gray.line" } : {}),
    ...colours,
  };
  return (
    <span
      className={`nb-icon${className ? ` ${className}` : ""}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: iconSvg(set, name, { size, colours: c, title }) }}
    />
  );
}
