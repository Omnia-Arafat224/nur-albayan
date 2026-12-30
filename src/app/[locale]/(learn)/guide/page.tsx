import { readFile } from "node:fs/promises";
import path from "node:path";

import { Guide, type Questions } from "@/components/screens/guide";
import { parse } from "@/modules/guide/markdown";
import { opened } from "@/modules/site/seo";

import questions from "../../../../../seed/guide/questions.json";

export const generateMetadata = opened("/guide", "seo.guide.title", "seo.guide.text");

/** The guide is written in Arabic and English; any other language shows the Arabic one. */
const WRITTEN = ["ar", "en"];

export default async function Page(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const code = WRITTEN.includes(locale) ? locale : "ar";
  const text = await readFile(path.join(process.cwd(), "seed", "guide", `${code}.md`), "utf8");
  const asked = questions.map((g) => ({
    for: g.for as Questions["for"],
    items: g.items.map((x) => ({ q: x.q[code as "ar" | "en"], a: x.a[code as "ar" | "en"] })),
  }));
  return <Guide blocks={parse(text)} questions={asked} lang={code} dir={code === "ar" ? "rtl" : "ltr"} />;
}
