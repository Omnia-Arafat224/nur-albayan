"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/components/app/app-data";
import { PageHead } from "@/components/book/parts";
import { Icon } from "@/components/book/icon";
import { Note } from "@/components/book/ui";

/** The teacher's classes; pressing one opens its live lesson at the page (by POST, never on a GET) and goes in. */
export function LivePick({
  page,
  race,
  classes,
}: {
  page: number;
  /** Opens at setting up a race instead of the cards. */
  race: boolean;
  classes: { id: string; name: string; students: number }[];
}) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const start = async (id: string) => {
    setBusy(id);
    const r = await fetch(`/api/v1/live/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ open: { page, race } }),
    }).catch(() => null);
    if (r?.ok) router.push(t.href(`/live/${id}?page=${page}`));
    else setBusy(null);
  };
  return (
    <main className="nb-page nb-live-pick">
      <PageHead
        bare
        title={t(race ? "games.race" : "live.pick")}
        intro={t("live.pickIntro", { page: t.num(page) })}
        back={{ href: t.href(race ? `/games?page=${page}` : `/cards/${page}`), label: t("live.back") }}
      />
      {classes.length === 0 ? (
        <Note>{t("live.noClass")}</Note>
      ) : (
        <ul className="nb-live-classes">
          {classes.map((c) => (
            <li key={c.id}>
              <button type="button" className="nb-card" disabled={busy !== null} onClick={() => void start(c.id)}>
                <Icon name="spotlight" size={30} tone="pink" />
                <b>{c.name}</b>
                <span className="nb-muted">{t("live.picked", { n: c.students })}</span>
                <span className="nb-btn nb-btn-primary">{t(race ? "live.race.setup" : "live.start")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
