import { notFound } from "next/navigation";

import { LiveRoom } from "@/components/live/live-room";
import { titled } from "@/modules/i18n/title";
import { liveRole } from "@/modules/live/access";
import { cachedLessons } from "@/modules/site/cached";

export const generateMetadata = titled("live.title");
export const dynamic = "force-dynamic";

/**
 * A class's live lesson, for its teacher and its students alike (who is who comes from the sign-in). Outside the
 * learner's layout: the lesson has its own bar, and nothing else on the screen.
 */
export default async function Page({ params, searchParams }: PageProps<"/[locale]/live/[room]">) {
  const { locale, room } = await params;
  const who = await liveRole(room);
  if (!who.role) notFound();
  const asked = Number((await searchParams).page);
  const lessons = await cachedLessons(locale);
  const pages = lessons.at(-1)?.bookPage ?? 1;
  const startPage = Number.isInteger(asked) && asked >= 1 && asked <= pages ? asked : 1;
  return <LiveRoom room={room} role={who.role} startPage={startPage} pages={pages} />;
}
