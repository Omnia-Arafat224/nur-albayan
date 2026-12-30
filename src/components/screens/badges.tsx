"use client";

import { useStaffReaderName } from "@/components/staff/reader-chip";
import { useToolUse } from "@/components/app/usage";
import { Certificates, stagesOf } from "@/components/app/certificates";
import { EffortLog } from "@/components/app/effort";
import { PersonalRecords } from "@/components/app/records";
import { MyLeaderboards } from "@/components/app/leaderboard";
import { useApp, useT } from "@/components/app/app-data";
import { useSkillLevel } from "@/components/app/skill-level";
import { useHideScores } from "@/components/app/sound";
import { Icon } from "@/components/book/icon";
import { Clay } from "@/components/book/clay";
import { PageHead } from "@/components/book/parts";
import { PRAISE } from "@/components/book/praise";
import { Button } from "@/components/book/ui";
import { pillVars } from "@/components/book/word";
import { active, type LocalProfile } from "@/modules/progress/local";
import { unitDone } from "@/modules/progress/skill";
import { useDevice } from "@/modules/progress/store";

import { LevelPanel, Medals } from "./achievements";

/** Every achievement in full: the level and the way up, the medals, the certificates, and the learner's own records. */
export function Badges() {
  useToolUse("badges");
  const { catalog } = useApp();
  const t = useT();
  const me = active(useDevice());
  const of = useStaffReaderName();
  // The level is the furthest unit of the book finished (modules/progress/skill); points stay for the score.
  const { levels, current } = useSkillLevel(me);
  const got = catalog.badges.filter((b) => me?.badges.includes(b.key)).length;
  const hideScores = useHideScores();

  return (
    <main className="nb-page">
      <PageHead
        bare
        title={of ? t("badges.pageOf", { name: of }) : t("badges.page")}
        intro={t("badges.pageIntro")}
        back={{ href: t.href("/profile"), label: t("nav.profile") }}
      />
      <div className="nb-badges-top">
        <div>
          <LevelPanel me={me} />
          <Medals
            me={me}
            title={t("badges.title")}
            side={
              <span className="nb-muted">
                {t("badges.count", { n: t.num(got), total: t.num(catalog.badges.length) })}
              </span>
            }
          />
        </div>
        {of && me && <Stickers me={me} name={of} />}
      </div>
      <section className="nb-card nb-anim-rise" aria-labelledby="nb-levels-title">
        <h2 className="nb-h2" id="nb-levels-title">
          {t("badges.levels")}
        </h2>
        <p className="nb-muted nb-m0">{t("level.how")}</p>
        <ol className="nb-levels">
          {levels.map((l) => {
            const state = l.key === current.key ? "here" : l.position < current.position ? "done" : "next";
            return (
              <li key={l.key} className={`nb-lv ${state}`} aria-current={state === "here" ? "step" : undefined}>
                <span className="nb-lv-no" aria-hidden="true">
                  {state === "done" ? <Icon name="check" size={20} tone="lime" /> : t.num(l.position)}
                </span>
                <b>{t(l.key)}</b>
                <span className="nb-muted">{l.unit ? t("level.by", { unit: l.unit.title }) : t("level.start")}</span>
                {state === "done" && <span className="nb-sr-only">{t("badges.levelDone")}</span>}
              </li>
            );
          })}
        </ol>
      </section>
      {me && <Certificates me={me} />}
      {me && <PersonalRecords log={me.log} hideScores={hideScores} name={of} />}
      {me && <EffortLog me={me} />}
      {!hideScores && <MyLeaderboards />}
    </main>
  );
}

/**
 * Beside a student's badges on a teacher's screen (TBadges board): badges are earned by reading, stickers are the
 * teacher's to give on a card; and the way to both a card and the latest certificate.
 */
function Stickers({ me, name }: { me: LocalProfile; name: string }) {
  const t = useT();
  const { lessons } = useApp();
  const next = lessons.find((l) => !me.records[String(l.bookPage)]?.completedCount) ?? lessons[0];
  const done = stagesOf(lessons, me).filter(unitDone).at(-1);
  return (
    <aside className="nb-card nb-stickers-card nb-no-print" aria-labelledby="nb-stickers-title">
      <Clay name="teacher" width={104} />
      <h2 className="nb-h3 nb-m0" id="nb-stickers-title">
        {t("badges.stickersTitle")}
      </h2>
      <p>{t("badges.stickersText", { name })}</p>
      <span className="nb-stickers-row" aria-hidden="true">
        {PRAISE.slice(0, 5).map((p) => (
          <span key={p.key} style={pillVars(p.palette)}>
            <Icon name={p.icon} size={26} />
          </span>
        ))}
      </span>
      <Button kind="yellow" icon="cards" href={t.href(`/cards/${next?.bookPage ?? 1}`)}>
        {t("badges.openCard")}
      </Button>
      {done && (
        <Button kind="soft" icon="certificate" href={t.href(`/badges/certificate/${done.position}`)}>
          {t("badges.printCert")}
        </Button>
      )}
    </aside>
  );
}
