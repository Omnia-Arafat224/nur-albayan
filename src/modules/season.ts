/**
 * The seasons the site dresses up for (Seasons board): Ramadan, the three days of Eid al-Fitr and the four of
 * Eid al-Adha, found by the Hijri calendar. The server works out the coming days once and sends them with the page;
 * a small script picks today's before the first paint, by the reader's own clock.
 */
export const SEASONS = ["ramadan", "fitr", "adha"] as const;
export type Season = (typeof SEASONS)[number];

/** One stretch of days, both ends in it, as "2027-02-08". */
export type SeasonDays = { season: Season; from: string; to: string };

/** The site's settings: one switch and one greeting for each season, and a day earlier or later for the new moon. */
export const seasonKey = (s: Season) => `season.${s}`;
export const greetingKey = (s: Season) => `season.${s}Greeting`;
export const SHIFT_KEY = "season.shift";

/** The address that shows a season before its days, for the administrator: ?season=ramadan. */
export const PREVIEW_PARAM = "season";

const DAY = 86_400_000;
const hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
  month: "numeric",
  day: "numeric",
  timeZone: "UTC",
});
const iso = (at: number) => new Date(at).toISOString().slice(0, 10);

/** The season a day belongs to by the calendar, before any setting. */
export function seasonOf(day: Date): Season | null {
  const parts = hijri.formatToParts(day);
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const [month, date] = [n("month"), n("day")];
  if (month === 9) return "ramadan";
  if (month === 10 && date <= 3) return "fitr";
  if (month === 12 && date >= 10 && date <= 13) return "adha";
  return null;
}

/**
 * The seasons of the coming two years that are switched on. `shift` moves them all by whole days, for a country
 * whose new moon was seen a day before or after the calendar's.
 */
export function seasonDays(now: Date, settings: Record<string, unknown>): SeasonDays[] {
  const asked = Number(settings[SHIFT_KEY]);
  const shift = Number.isInteger(asked) ? Math.max(-2, Math.min(2, asked)) : 0;
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 35 * DAY;
  const out: SeasonDays[] = [];
  let last: Season | null = null;
  for (let i = 0; i < 800; i++) {
    const season = seasonOf(new Date(start + i * DAY));
    const day = iso(start + (i + shift) * DAY);
    if (season && season === last) out[out.length - 1].to = day;
    else if (season) out.push({ season, from: day, to: day });
    last = season;
  }
  return out.filter((d) => settings[seasonKey(d.season)] !== false);
}

/** The script that marks <html data-season> before the first paint; the season stays while the reader moves about. */
export const seasonBoot = (days: SeasonDays[]) =>
  `try{var d=new Date(),p=function(n){return(n<10?"0":"")+n},t=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()),q=new URLSearchParams(location.search).get(${JSON.stringify(PREVIEW_PARAM)}),s=${JSON.stringify(SEASONS)}.indexOf(q)>=0?q:(${JSON.stringify(days)}.find(function(x){return x.from<=t&&t<=x.to})||{}).season;if(s)document.documentElement.dataset.season=s}catch(e){}`;
