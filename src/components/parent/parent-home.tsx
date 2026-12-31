"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { WeekBars } from "@/components/app/effort";
import { useInBrowser } from "@/components/app/in-browser";
import { Avatar } from "@/components/app/header";
import { Icon } from "@/components/book/icon";
import { Button, LinkCard, Panel, Note } from "@/components/book/ui";
import { ScrollBox } from "@/components/book/parts";
import { useHome } from "@/components/screens/home-parts";
import { isDone } from "@/components/screens/journey";
import { effortTotals, type LocalProfile, openMistakes } from "@/modules/progress/local";
import { skillLevelOf, unitsOf } from "@/modules/progress/skill";
import { readDevice, useDevice, writeDevice } from "@/modules/progress/store";

import { AddChild } from "./add-child";
import { useLinkedChild } from "./children";
import { FromTeacher, PracticeBox } from "./parts";

/** How many of the words to practise the first screen shows. */
const WORDS = 6;

/**
 * "My readers" (the Parent board): the parent's children, one of them picked, then what to do with that one: teach
 * them now from the page they are on, follow their progress, play, practise and see their badges. The pick is the
 * reader of the whole site, so the book, the games and the words open with the same child.
 */
export function ParentHome({ startAdding, canLink }: { startAdding: boolean; canLink: boolean }) {
  const t = useT();
  const { profiles } = useDevice();
  const inBrowser = useInBrowser();
  const home = useHome();
  const { me } = home;
  const linked = useLinkedChild(me);
  const [adding, setAdding] = useState<"new" | "class" | null>(startAdding ? "new" : null);
  const router = useRouter();
  // Opened by the menu's "add a child" (?add): the address goes back too, so the menu can open it again.
  const close = () => {
    setAdding(null);
    if (startAdding) router.replace(t.href("/parent"));
  };
  const page = home.next ?? home.lessons[0];
  const hard = me ? openMistakes(me).length : 0;
  return (
    <div className="nb-stack-lg">
      <div className="nb-parent-head nb-row">
        <div>
          <h1 className="nb-h1 nb-m0">{t("parent.title")}</h1>
          <p className="nb-muted nb-m0">{t(profiles.length ? "parent.intro" : "parent.first")}</p>
        </div>
        {profiles.length > 0 && (
          <Button kind="soft" onClick={() => setAdding("new")} className="nb-w-auto">
            <span aria-hidden="true">+</span> {t("parent.add")}
          </Button>
        )}
      </div>
      <ScrollBox label={t("parent.title")}>
        <ul className="nb-plain nb-kids" aria-label={t("parent.pick")}>
          {profiles.map((p) => (
            <li key={p.id}>
              <Kid child={p} picked={p.id === me?.id} />
            </li>
          ))}
          <li>
            <button type="button" className="nb-kid nb-kid-add nb-tr-press" onClick={() => setAdding("new")}>
              <span className="nb-kid-plus" aria-hidden="true">
                +
              </span>
              <b>{t("parent.add")}</b>
              <span className="nb-muted nb-small">{t("parent.addText")}</span>
            </button>
          </li>
        </ul>
      </ScrollBox>
      {me && (
        <>
          <div className="nb-parent-two">
            <section className="nb-hero-go nb-parent-teach" aria-labelledby="nb-parent-teach">
              <h2 className="nb-h2 nb-m0" id="nb-parent-teach">
                {t("parent.teach", { name: me.name })}
              </h2>
              <p className="nb-m0">{t("parent.teachText")}</p>
              <div className="nb-row nb-wrap">
                <Button kind="yellow" icon="play" href={t.href(home.pagePath(page?.bookPage ?? 1))} className="nb-w-auto">
                  {t("parent.startAt", { page: t.num(page?.bookPage ?? 1) })}
                </Button>
                <Button kind="soft" href={t.href("/cards")} className="nb-w-auto nb-hero-go-alt">
                  {t("parent.openBook")}
                </Button>
              </div>
            </section>
            <Panel title={t("parent.follow")} intro={t("parent.followText")} icon="flag" headId="nb-parent-follow">
              <Button kind="soft" href={t.href("/parent/child")} className="nb-w-auto nb-self-start nb-parent-more">
                {t("parent.details")}
              </Button>
            </Panel>
          </div>
          <div className="nb-parent-links">
            <LinkCard
              href={t.href("/games")}
              icon="cards"
              title={t("parent.play")}
              hint={t("parent.playText")}
              tint="color.pill.yellow.fill"
            />
            <LinkCard
              href={t.href("/words?part=practice")}
              icon="box"
              title={t("parent.navWords")}
              hint={hard ? t("parent.hardText", { n: t.num(hard) }) : t("parent.hardNone")}
              tint="color.pill.pink.fill"
            />
            <LinkCard
              href={t.href("/badges")}
              icon="crown"
              title={t("parent.navBadges")}
              hint={t("parent.badgesText")}
              tint="color.pill.lavender.fill"
            />
          </div>
          <div className="nb-my-cols">
            <Panel
              title={`${me.name} · ${t("parent.minutes")}`}
              headId="nb-parent-minutes"
              side={<span className="nb-muted nb-small">{t("parent.lastWeek")}</span>}
            >
              <WeekBars me={me} />
            </Panel>
            <aside className="nb-my-side">
              <PracticeBox child={me} most={WORDS} />
              <FromTeacher linked={linked} onLink={canLink ? () => setAdding("class") : undefined} />
            </aside>
          </div>
        </>
      )}
      <Note icon="check">{t("parent.saved")}</Note>
      {/* A window is drawn in the browser only, and "?add" asks for it from the start. */}
      {adding && inBrowser && (
        <AddChild canLink={canLink} startLinking={adding === "class"} onClose={close} />
      )}
    </div>
  );
}

/** One child: who they are, their level, and three figures. Pressing it makes them the one read with. */
function Kid({ child, picked }: { child: LocalProfile; picked: boolean }) {
  const t = useT();
  const { lessons } = useApp();
  const level = skillLevelOf(unitsOf(lessons, child)).current;
  const hard = openMistakes(child).length;
  const figures = [
    { n: effortTotals(child).days, label: "parent.days" },
    { n: lessons.filter((l) => isDone(child, l.bookPage)).length, label: "parent.pages" },
    { n: hard, label: "parent.hard", tint: hard > 0 },
  ];
  return (
    <button
      type="button"
      className="nb-kid nb-tr-press"
      aria-pressed={picked}
      onClick={() => writeDevice({ ...readDevice(), activeId: child.id })}
    >
      <span className="nb-kid-who">
        <Avatar big profile={child} />
        <span>
          <b>{child.name}</b>
          <small>{t(level.key)}</small>
        </span>
        {picked && (
          <span className="nb-kid-tick" aria-hidden="true">
            <Icon name="check" size={18} colours={{ fill: "color.action.ink", line: "color.action.ink" }} />
          </span>
        )}
      </span>
      <span className="nb-kid-figures">
        {figures.map((f) => (
          <span key={f.label} data-tint={f.tint ? "" : undefined}>
            <b>{t.num(f.n)}</b>
            <small>{t(f.label)}</small>
          </span>
        ))}
      </span>
    </button>
  );
}
