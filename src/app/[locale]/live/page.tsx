import { redirect } from "next/navigation";

import { LivePick } from "@/components/live/live-pick";
import { requireStaff } from "@/components/staff/access";
import { classPicture } from "@/modules/classroom/pictures";
import { classesAllowed, listClassrooms } from "@/modules/classroom/service";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("live.title");
export const dynamic = "force-dynamic";

/** The teacher picks the class whose live lesson starts at `?page=` (the tools bar's button leads here), or at a race with `?race=1` (from the games). */
export default async function Page({ params, searchParams }: PageProps<"/[locale]/live">) {
  const { locale } = await params;
  const query = await searchParams;
  const asked = Number(query.page);
  const race = query.race === "1";
  const page = Number.isInteger(asked) && asked >= 1 && asked <= 200 ? asked : 1;
  const { db, viewer } = await requireStaff(locale, "classrooms.manage");
  if (!(await classesAllowed(db))) redirect(`/${locale}/cards/${page}`);
  const classes = await listClassrooms(db, viewer);
  return <LivePick page={page} race={race} classes={classes.map((c) => ({ id: c.id, name: c.name, students: Number(c.students), picture: classPicture(c.id, c.picture) }))} />;
}
