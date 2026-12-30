"use client";

import { LangSwitch } from "@/components/app/lang-switch";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import Link from "@/components/app/link";
import { useApp, useT } from "@/components/app/app-data";
import { Avatar, Brand } from "@/components/app/header";
import { GradeButtons } from "@/components/app/keys";
import { Seg } from "@/components/book/controls";
import { Icon } from "@/components/book/icon";
import { Note } from "@/components/book/ui";
import { Pill, tokenVar } from "@/components/book/word";
import { useLessonLoad } from "@/components/screens/use-lesson";
import type { Item } from "@/modules/content/service";
import { ask, markCard, markCell, setActivity, setGame, setPage } from "@/modules/live/moves";
import {
  ACTIVITIES,
  isTheirTurn,
  LIVE_GAMES,
  openQuestion,
  type Activity,
  type LivePerson,
  type LiveState,
  type LiveView,
} from "@/modules/live/shared";

import { LiveRace } from "./live-race";
import { type LiveLink, useLive } from "./use-live";

/** A word of the page as the live screens draw it. */
export type LiveWord = Pick<Item, "id" | "segments" | "script" | "card"> & { kind: string };
export type Scope = "all" | "group" | "one";

const GAME_ICON: Record<string, string> = {
  wheel: "wheel",
  boxes: "box",
  curtain: "curtain",
  tiles: "tiles",
  honeycomb: "hexagon",
  deck: "cards",
};

/** The page's words that can be read and marked, in book order. */
function useWords(page: number) {
  const { locale } = useApp();
  const { lesson } = useLessonLoad(page, locale.code);
  return useMemo(() => {
    const list: LiveWord[] = (lesson?.sections ?? []).flatMap((s) =>
      s.kind === "rule_definition"
        ? []
        : s.items.filter((i) => i.isDrillable).map((i) => ({ id: i.id, segments: i.segments, script: i.script, card: i.card, kind: s.kind })),
    );
    return { list, byId: new Map(list.map((w) => [w.id, w])), lesson, ready: Boolean(lesson) };
  }, [lesson]);
}

/** A word drawn as the book prints it. */
export function Word({ w, size = 44, palette = "yellow" }: { w: LiveWord | undefined; size?: number; palette?: string }) {
  if (!w) return null;
  return <Pill segments={w.segments} script={w.script} card={w.card} kind={w.kind} palette={palette} size={size} />;
}

/** A classmate's picture in their colour. */
export function Face({ p }: { p: Pick<LivePerson, "avatar" | "colorTokenKey"> }) {
  return <Avatar profile={p} />;
}

/** Plays the recording of the word to listen for. */
export function SoundButton({ src, big }: { src: string | null; big?: boolean }) {
  const t = useT();
  const audio = useRef<HTMLAudioElement | null>(null);
  if (!src) return null;
  return (
    <button
      type="button"
      className={`nb-live-sound${big ? " nb-live-sound-big" : ""}`}
      aria-label={t("live.listen")}
      title={t("live.listen")}
      onClick={() => {
        audio.current?.pause();
        audio.current = new Audio(src);
        void audio.current.play().catch(() => {});
      }}
    >
      <Icon name="sound" size={big ? 34 : 26} colours={{ fill: "color.surface", line: "color.surface" }} />
    </button>
  );
}

/** Screen time on the server's clock, moved on a few times a second while something counts down. */
export function useClock(link: LiveLink, running: boolean) {
  const [now, setNow] = useState(() => link.now());
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(link.now()), 250);
    return () => window.clearInterval(id);
  }, [running, link]);
  return running ? now : link.now();
}

/**
 * The live lesson (Live* boards): one screen for the teacher, who says what is on every student's screen, and one
 * for each student, who sees it, answers when it is their turn and cheers their classmates.
 */
export function LiveRoom({ room, role, startPage, pages }: { room: string; role: "teacher" | "student"; startPage: number; pages: number }) {
  const t = useT();
  const link = useLive(room);
  const { view, over } = link;
  const page = view?.state.page ?? startPage;
  const words = useWords(page);
  const [scope, setScope] = useState<Scope | null>(null);
  const [group, setGroup] = useState<string[]>([]);
  const stage = useRef<HTMLElement>(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === stage.current && stage.current !== null);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  if (over && !view) return <LiveOver role={role} link={link} startPage={startPage} />;
  if (!view) return <div className="nb-live nb-live-wait" aria-busy="true" />;
  if (over) return <LiveOver role={role} link={link} startPage={view.state.page} />;

  const s = view.state;
  const teacher = view.role === "teacher";
  const ids = words.list.map((w) => w.id);
  const write = (next: LiveState) => void link.write(next);
  const shownScope: Scope = scope ?? (!s.turn ? "all" : s.turn.length === 1 ? "one" : "group");
  const online = view.people.filter((p) => p.online);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stage.current?.requestFullscreen?.().catch(() => {});
  };
  const ctx: StageCtx = { view, link, words, write, teacher, ids, full, toggleFull, group, setGroup, scope: shownScope };

  return (
    <div className="nb-live" data-role={view.role}>
      <LiveHead view={view} link={link} scope={shownScope} onScope={(sc) => {
        setScope(sc);
        if (sc === "all") write({ ...s, turn: null });
        else if (sc === "group") write({ ...s, turn: group });
        else write({ ...s, turn: [s.turn?.[0] ?? online[0]?.id ?? view.people[0]?.id].filter(Boolean) as string[] });
      }} />
      {teacher && (
        <ActivityBar
          state={s}
          pages={pages}
          onActivity={(a) => write(setActivity(s, a, ids))}
          onPage={(n) => write(setPage(s, n))}
        />
      )}
      <main className="nb-live-main">
        <section ref={stage} className="nb-card nb-live-stage" aria-live="polite" data-full={full ? "" : undefined}>
          {failed(link) && <p className="nb-live-failed">{t("live.failed")}</p>}
          {!teacher && view.away ? (
            <Away />
          ) : !words.ready ? null : ids.length === 0 ? (
            <Note>{t("live.noWords")}</Note>
          ) : s.activity === "race" ? (
            <LiveRace ctx={ctx} />
          ) : (
            <>
              <TurnBanner ctx={ctx} />
              {s.activity === "card" && <CardStage ctx={ctx} />}
              {s.activity === "ask" && <AskStage ctx={ctx} />}
              {s.activity === "game" && <GameStage ctx={ctx} />}
              {s.activity === "page" && <PageStage ctx={ctx} />}
            </>
          )}
          {!teacher && <Classmates view={view} link={link} />}
          <Floats view={view} />
        </section>
        {teacher && <Roster ctx={ctx} onScope={setScope} />}
      </main>
    </div>
  );
}

const failed = (link: LiveLink) => link.failed;

export type StageCtx = {
  view: LiveView;
  link: LiveLink;
  words: ReturnType<typeof useWords>;
  write: (next: LiveState) => void;
  teacher: boolean;
  ids: string[];
  full: boolean;
  toggleFull: () => void;
  group: string[];
  setGroup: (g: string[]) => void;
  scope: Scope;
};

/** The bar at the top: the book's name, that this is a live lesson, the class and page, and the way out. */
function LiveHead({ view, link, scope, onScope }: { view: LiveView; link: LiveLink; scope: Scope; onScope: (s: Scope) => void }) {
  const t = useT();
  const router = useRouter();
  const s = view.state;
  const me = view.people.find((p) => p.id === view.me);
  return (
    <header className="nb-live-head">
      <span className="nb-visit-strip" aria-hidden="true">
        {["magenta", "red", "teal", "blue"].map((c) => (
          <i key={c} style={{ background: tokenVar(`color.${c}`) }} />
        ))}
      </span>
      <div className="nb-live-bar">
        <Brand href={view.role === "teacher" ? `/cards/${s.page}` : "/cards"} />
        <span className="nb-live-badge">
          <i aria-hidden="true" /> {t("live.badge")}
        </span>
        <h1 className="nb-live-where">{t("live.where", { room: view.room, page: t.num(s.page) })}</h1>
        <span className="nb-live-head-end">
          <LangSwitch />
          {view.role === "teacher" ? (
            <>
              <Seg
                label={t("live.scopeLabel")}
                value={scope}
                onChange={onScope}
                options={(["all", "group", "one"] as const).map((v) => ({ value: v, label: t(`live.scope.${v}`) }))}
              />
              <button
                type="button"
                className="nb-btn nb-btn-soft"
                onClick={async () => {
                  await link.write({ ...s, paused: true });
                  router.push(t.href(`/cards/${s.page}`));
                }}
              >
                {t("live.pause")}
              </button>
              <button
                type="button"
                className="nb-btn nb-btn-danger"
                onClick={async () => {
                  await link.end();
                  router.push(t.href("/teacher/classes"));
                }}
              >
                {t("live.end")}
              </button>
            </>
          ) : (
            <>
              {me && (
                <span className="nb-live-me">
                  <Face p={me} /> {me.name}
                </span>
              )}
              <Link href={t.href("/cards")} className="nb-btn nb-btn-soft">
                {t("live.leave")}
              </Link>
            </>
          )}
        </span>
      </div>
    </header>
  );
}

/** The teacher's choice of what the class does now, and the page. */
function ActivityBar({ state, pages, onActivity, onPage }: { state: LiveState; pages: number; onActivity: (a: Activity) => void; onPage: (n: number) => void }) {
  const t = useT();
  const [typed, setTyped] = useState<string | null>(null);
  const go = (v: string) => {
    const n = Number(v);
    setTyped(null);
    if (Number.isInteger(n) && n >= 1 && n <= pages && n !== state.page) onPage(n);
  };
  return (
    <nav className="nb-live-acts" aria-label={t("live.now")}>
      <span className="nb-live-acts-label">{t("live.now")}</span>
      <div className="nb-live-tabs" role="group" aria-label={t("live.now")}>
        {ACTIVITIES.map((a) => (
          <button key={a} type="button" aria-pressed={state.activity === a} onClick={() => onActivity(a)}>
            {t(`live.act.${a}`)}
          </button>
        ))}
      </div>
      <label className="nb-live-page">
        <span>{t("live.page")}</span>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={pages}
          value={typed ?? String(state.page)}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={(e) => go(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && go((e.target as HTMLInputElement).value)}
        />
        <span className="nb-muted">{t("live.pageOf", { n: t.num(pages) })}</span>
      </label>
    </nav>
  );
}

/** Who answers now, over the activity, with full screen on the far side. */
function TurnBanner({ ctx }: { ctx: StageCtx }) {
  const t = useT();
  const { view, teacher } = ctx;
  const s = view.state;
  const mine = Boolean(view.me && s.turn?.includes(view.me));
  const on = s.turn ? view.people.filter((p) => s.turn!.includes(p.id)) : view.people.filter((p) => p.online);
  let text = s.turn ? (mine ? t("live.yourTurn") : t("live.answersNow", { name: on.map((p) => p.name).join(t("a11y.sep")) })) : t("live.allAnswer");
  let tone = mine ? "turn" : "all";
  if (s.activity === "card" && s.mark) {
    text = s.mark.ok ? (mine ? t("live.wellSeen") : t("live.rightOther")) : mine ? t("live.tryAgain") : t("live.goodTry");
    tone = s.mark.ok ? "right" : tone;
  }
  if (s.activity === "ask" && view.mine && s.turn) {
    const ok = view.mine.right;
    text = ok ? (mine ? t("live.wellSeen") : t("live.rightOther")) : mine ? t("live.tryAgain") : t("live.goodTry");
    tone = ok ? "right" : tone;
  }
  return (
    <div className="nb-live-banner" data-tone={tone}>
      <span className="nb-live-faces" aria-hidden="true">
        {on.slice(0, 4).map((p) => (
          <Face key={p.id} p={p} />
        ))}
      </span>
      <b>{text}</b>
      <FullButton ctx={ctx} />
      {teacher && null}
    </div>
  );
}

export function FullButton({ ctx }: { ctx: StageCtx }) {
  const t = useT();
  const label = ctx.full ? t("live.fullscreenOff") : t("live.fullscreen");
  return (
    <button type="button" className="nb-live-full" aria-label={label} title={label} onClick={ctx.toggleFull}>
      <Icon name={ctx.full ? "close" : "fullscreen"} size={20} />
    </button>
  );
}

/** One card in front of the class: the teacher moves through the page and marks each reading. */
function CardStage({ ctx }: { ctx: StageCtx }) {
  const t = useT();
  const { view, words, teacher, write } = ctx;
  const s = view.state;
  const at = Math.min(s.card, words.list.length - 1);
  const w = words.list[at];
  const mine = Boolean(view.me && s.turn?.includes(view.me));
  const go = (i: number) => write({ ...s, card: i, mark: null });
  // Read right, the class sees it a moment, then the next card comes; read wrong, the card stays for another try.
  const grade = (ok: boolean) => {
    const marked = markCard(s, ok);
    write(marked);
    if (ok && at < words.list.length - 1) window.setTimeout(() => write({ ...marked, card: at + 1, mark: null }), 1200);
  };
  return (
    <div className="nb-live-card">
      <div className="nb-live-cardtop">
        <span className="nb-live-hint">{t("live.cardOf", { n: t.num(at + 1), total: t.num(words.list.length) })}</span>
        {teacher && (
          <ol className="nb-live-dots-nav">
            {words.list.map((x, i) => (
              <li key={x.id}>
                <button
                  type="button"
                  aria-label={t("live.cardOf", { n: t.num(i + 1), total: t.num(words.list.length) })}
                  aria-current={i === at ? "step" : undefined}
                  data-done={i < at ? "" : undefined}
                  onClick={() => go(i)}
                />
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="nb-live-cardrow">
        {teacher && (
          <button type="button" className="nb-live-side-btn" aria-label={t("live.cardLess")} disabled={at === 0} onClick={() => go(at - 1)}>
            <Icon name="back" size={26} tone="lavender" />
          </button>
        )}
        <div className="nb-live-cardbox" data-mark={s.mark ? (s.mark.ok ? "right" : "wrong") : undefined}>
          <Word w={w} size={110} />
        </div>
        {teacher && (
          <button
            type="button"
            className="nb-live-side-btn"
            aria-label={t("live.cardMore")}
            disabled={at >= words.list.length - 1}
            onClick={() => go(at + 1)}
          >
            <Icon name="forward" size={26} tone="lavender" />
          </button>
        )}
      </div>
      {!teacher && (
        <p className="nb-live-hint">{mine ? t("live.readAloud") : s.turn ? t("live.listenMate") : t("live.allRead")}</p>
      )}
      {teacher && (
        <div className="nb-live-controls">
          <GradeButtons keys="grade" onGrade={(g) => grade(g === "correct")} />
        </div>
      )}
    </div>
  );
}

/** A question to all: hear a word (or see it), and pick it among four. */
function AskStage({ ctx }: { ctx: StageCtx }) {
  const t = useT();
  const { view, words, teacher, write, link, ids } = ctx;
  const s = view.state;
  const q = s.ask;
  if (!q) return null;
  const can = !teacher && view.me !== null && isTheirTurn(s, view.me) && !s.paused;
  return (
    <div className="nb-live-ask">
      <div className="nb-live-q">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
        <img className="nb-live-giraffe" src="/clay/giraffe.svg" alt="" />
        <div>
          <h2>{q.kind === "hear" ? t("live.hear") : t("live.see")}</h2>
          {q.kind === "hear" ? (
            view.sound ? (
              <SoundButton src={view.sound} big />
            ) : teacher ? (
              <p className="nb-live-hint">
                {t("live.readThis")} <Word w={words.byId.get(q.right)} size={30} />
              </p>
            ) : (
              <p className="nb-live-hint">{t("live.teacherReads")}</p>
            )
          ) : (
            <p className="nb-live-target" lang="ar">
              {words.byId.get(q.right)?.segments.map((x) => x.text).join("")}
            </p>
          )}
        </div>
      </div>
      <Choices
        items={q.items}
        words={words.byId}
        tally={teacher ? view.tally : null}
        picked={view.mine?.item ?? null}
        right={view.mine ? (view.mine.right ? view.mine.item : null) : null}
        can={can}
        onPick={(item) => void link.send({ answer: { round: q.round, item } })}
      />
      {teacher && (
        <div className="nb-live-controls">
          <button type="button" className="nb-btn nb-btn-primary" onClick={() => write(ask(s, ids, q.kind))}>
            {t("live.nextQ")}
          </button>
        </div>
      )}
    </div>
  );
}

/** Four words to choose from; on the teacher's screen each says how many picked it. */
export function Choices({
  items,
  words,
  tally,
  picked,
  right,
  can,
  onPick,
}: {
  items: string[];
  words: Map<string, LiveWord>;
  tally: Record<string, number> | null;
  picked: string | null;
  /** The right word, once known to this screen. */
  right: string | null;
  can: boolean;
  onPick: (item: string) => void;
}) {
  const t = useT();
  return (
    <ul className="nb-live-choices">
      {items.map((id) => (
        <li key={id}>
          <button
            type="button"
            disabled={!can}
            aria-pressed={picked === id}
            data-state={right === id ? "right" : picked === id && right !== null ? "" : picked === id ? "wrong" : undefined}
            onClick={() => onPick(id)}
          >
            <Word w={words.get(id)} size={48} palette="lavender" />
            {tally && <span className="nb-live-count">{t("live.picked", { n: tally[id] ?? 0 })}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** A game for the whole class: whoever has the turn opens a word, reads it, and the teacher marks it. */
function GameStage({ ctx }: { ctx: StageCtx }) {
  const t = useT();
  const { view, words, teacher, write, link, ids } = ctx;
  const s = view.state;
  const g = s.game;
  if (!g)
    return (
      <div className="nb-live-game">
        <h2 className="nb-live-title">{teacher ? t("live.gamePick") : t("live.gameWait")}</h2>
        {teacher && (
          <ul className="nb-live-games">
            {LIVE_GAMES.map((k) => (
              <li key={k}>
                <button type="button" onClick={() => write(setGame(s, k, ids))}>
                  <Icon name={GAME_ICON[k]} size={30} />
                  <b>{t(`live.game.${k}`)}</b>
                  <span className="nb-muted">{t(`live.game.${k}.hint`)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  const mine = view.me !== null && Boolean(s.turn?.includes(view.me));
  const can = teacher || (mine && !s.paused);
  const done = g.items.every((i) => g.open.includes(i));
  const openCell = (id: string) => (teacher ? write({ ...s, game: { ...g, now: id } }) : void link.send({ cell: { item: id } }));
  return (
    <div className="nb-live-game">
      <h2 className="nb-live-title">
        <Icon name={GAME_ICON[g.key]} size={26} /> {t(`live.game.${g.key}`)} ·{" "}
        <span className="nb-muted">{teacher ? t("live.gameOn") : mine ? t("live.gameYours") : t("live.gameGo")}</span>
      </h2>
      {g.now ? (
        <div className="nb-live-reveal nb-anim-pop">
          <Word w={words.byId.get(g.now)} size={90} />
          {teacher ? (
            <GradeButtons keys="grade" onGrade={(r) => write(markCell(s, r === "correct"))} />
          ) : (
            <p className="nb-live-hint">{mine ? t("live.readAloud") : t("live.listenMate")}</p>
          )}
        </div>
      ) : done ? (
        <p className="nb-live-title">{t("live.gameDone")}</p>
      ) : null}
      <ul className={`nb-live-cells nb-live-cells-${g.key}`}>
        {g.items.map((id, i) => {
          const open = g.open.includes(id);
          return (
            <li key={id}>
              <button
                type="button"
                disabled={!can || open || Boolean(g.now)}
                data-open={open ? "" : undefined}
                data-now={g.now === id ? "" : undefined}
                aria-label={open ? undefined : t("live.gameCell", { n: t.num(i + 1) })}
                onClick={() => openCell(id)}
              >
                {open ? <Word w={words.byId.get(id)} size={26} palette="mint" /> : <b>{t.num(i + 1)}</b>}
              </button>
            </li>
          );
        })}
      </ul>
      {teacher && (done || g.open.length > 0) && (
        <div className="nb-live-controls">
          <button type="button" className="nb-btn nb-btn-soft" onClick={() => write({ ...s, game: null })}>
            {t("live.gameAgain")}
          </button>
        </div>
      )}
    </div>
  );
}

/** The whole page: the teacher points at a word, and it lights up on every screen. */
function PageStage({ ctx }: { ctx: StageCtx }) {
  const t = useT();
  const { view, words, teacher, write } = ctx;
  const s = view.state;
  const lesson = words.lesson;
  if (!lesson) return null;
  return (
    <div className="nb-live-page-view">
      <div className="nb-live-sheet">
        <h2>{lesson.title}</h2>
        {lesson.sections
          .filter((sec) => sec.kind !== "rule_definition")
          .map((sec) => (
            <ul key={sec.id} className="nb-live-words">
              {sec.items
                .filter((i) => i.isDrillable)
                .map((i) => {
                  const w = words.byId.get(i.id);
                  return (
                    <li key={i.id}>
                      {teacher ? (
                        <button type="button" aria-pressed={s.at === i.id} onClick={() => write({ ...s, at: s.at === i.id ? null : i.id })}>
                          <Word w={w} size={34} palette={s.at === i.id ? "yellow" : "sky"} />
                        </button>
                      ) : (
                        <span data-at={s.at === i.id ? "" : undefined}>
                          <Word w={w} size={34} palette={s.at === i.id ? "yellow" : "sky"} />
                        </span>
                      )}
                    </li>
                  );
                })}
            </ul>
          ))}
      </div>
      <p className="nb-live-hint">{teacher ? t("live.pageHintT") : t("live.pageHintS")}</p>
    </div>
  );
}

/** The students in the lesson: who is here, who answered, and the teacher's turn buttons. */
function Roster({ ctx, onScope }: { ctx: StageCtx; onScope: (s: Scope) => void }) {
  const t = useT();
  const { view, write, scope, group, setGroup } = ctx;
  const s = view.state;
  const q = openQuestion(s);
  const online = view.people.filter((p) => p.online).length;
  const status = (p: LivePerson) => {
    if (!p.online) return t("live.st.away");
    if (scope === "group" && !group.includes(p.id)) return t("live.st.out");
    const turn = isTheirTurn(s, p.id);
    if (q && turn) {
      if (!p.answered) return t("live.st.thinking");
      if (s.activity === "ask" && s.turn) return p.item === q.right ? t("live.st.right") : t("live.st.wrong");
      return t("live.st.answered");
    }
    if (s.turn?.length === 1 && s.turn[0] === p.id) return t("live.st.turn");
    return s.turn && !turn ? t("live.st.watching") : "";
  };
  return (
    <aside className="nb-live-side">
      <section className="nb-card nb-live-roster">
        <div className="nb-live-roster-head">
          <h2>{scope === "group" ? t("live.rosterGroup") : scope === "one" ? t("live.rosterOne") : t("live.roster")}</h2>
          <span className="nb-live-online">{t("live.online", { n: online })}</span>
        </div>
        <button
          type="button"
          className="nb-btn nb-btn-primary nb-live-all"
          onClick={() => {
            onScope("all");
            write({ ...s, turn: null, mark: null });
          }}
        >
          {scope === "one" ? t("live.askAllNow") : t("live.askAll")}
        </button>
        <ul>
          {view.people.map((p) => {
            const inGroup = group.includes(p.id);
            const turn = s.turn?.length === 1 && s.turn[0] === p.id;
            return (
              <li key={p.id} data-turn={turn ? "" : undefined} data-off={p.online ? undefined : ""}>
                <span className="nb-live-face">
                  <Face p={p} />
                  <i data-on={p.online ? "" : undefined} aria-hidden="true" />
                </span>
                <span className="nb-live-who">
                  <b>{p.name}</b>
                  <span className="nb-muted">{status(p)}</span>
                </span>
                {scope === "group" ? (
                  <button
                    type="button"
                    className="nb-btn nb-btn-soft"
                    aria-pressed={inGroup}
                    onClick={() => {
                      const next = inGroup ? group.filter((x) => x !== p.id) : [...group, p.id];
                      setGroup(next);
                      write({ ...s, turn: next, mark: null });
                    }}
                  >
                    {inGroup ? t("live.inGroup") : t("live.add")}
                  </button>
                ) : (
                  !turn && (
                    <button
                      type="button"
                      className="nb-btn nb-btn-soft"
                      onClick={() => {
                        onScope("one");
                        write({ ...s, turn: [p.id], mark: null });
                      }}
                    >
                      {t("live.give")}
                    </button>
                  )
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <Note>{t("live.note")}</Note>
    </aside>
  );
}

/** Under a student's activity: their teacher and classmates, and the cheers while another reads. */
function Classmates({ view, link }: { view: LiveView; link: LiveLink }) {
  const t = useT();
  const s = view.state;
  const mates = view.people.filter((p) => p.online && p.id !== view.me);
  const watching = Boolean(s.turn && view.me && !s.turn.includes(view.me));
  return (
    <footer className="nb-live-mates">
      <span>{t("live.with")}</span>
      <span className="nb-live-teacher">
        <Icon name="profile" size={18} /> {t("live.yourTeacher")}
      </span>
      <span className="nb-live-faces" aria-hidden="true">
        {mates.slice(0, 10).map((p) => (
          <Face key={p.id} p={p} />
        ))}
      </span>
      <span className="nb-muted">{t("live.mates", { n: mates.length })}</span>
      {watching && !view.away && (
        <span className="nb-live-cheer">
          {t("live.cheer")}
          <button type="button" className="nb-btn nb-btn-soft" onClick={() => void link.send({ cheer: "stars" })}>
            <Icon name="star" size={18} tone="yellow" /> {t("live.star")}
          </button>
          <button type="button" className="nb-btn nb-btn-soft" onClick={() => void link.send({ cheer: "claps" })}>
            <Icon name="hand" size={18} tone="peach" /> {t("live.clap")}
          </button>
        </span>
      )}
    </footer>
  );
}

/** A star or clapping that just came floats up on every screen. */
function Floats({ view }: { view: LiveView }) {
  const t = useT();
  const total = (k: "stars" | "claps") => view.people.reduce((n, p) => n + p[k], 0);
  const stars = total("stars");
  const claps = total("claps");
  const [had, setHad] = useState({ stars, claps });
  const [floats, setFloats] = useState<{ id: string; kind: "stars" | "claps" }[]>([]);
  // A new cheer since the last answer: shown now (state set while rendering, not in an effect).
  if (had.stars !== stars || had.claps !== claps) {
    const add = [...(stars > had.stars ? ["stars" as const] : []), ...(claps > had.claps ? ["claps" as const] : [])];
    setHad({ stars, claps });
    if (add.length) setFloats([...floats, ...add.map((kind) => ({ id: `${stars}:${claps}:${kind}`, kind }))].slice(-4));
  }
  useEffect(() => {
    if (!floats.length) return;
    const id = window.setTimeout(() => setFloats((f) => f.slice(1)), 2600);
    return () => window.clearTimeout(id);
  }, [floats]);
  return (
    <div className="nb-live-floats" aria-hidden="true">
      {floats.map((f) => (
        <span key={f.id} className="nb-live-float">
          <Icon name={f.kind === "stars" ? "star" : "hand"} size={22} tone={f.kind === "stars" ? "yellow" : "peach"} /> {t(`live.cheered.${f.kind}`)}
        </span>
      ))}
    </div>
  );
}

/** While the teacher is away: the students wait, and the lesson comes back by itself. */
function Away() {
  const t = useT();
  return (
    <div className="nb-live-away">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
      <img src="/clay/teacher.svg" alt="" />
      <h2>{t("live.awayTitle")}</h2>
      <p className="nb-muted">{t("live.awayText")}</p>
      <span className="nb-live-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

/** No lesson open: a teacher may start it; a student goes back to their home. */
function LiveOver({ role, link, startPage }: { role: "teacher" | "student"; link: LiveLink; startPage: number }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  return (
    <main className="nb-live nb-live-none">
      <LangSwitch />
      <section className="nb-card nb-live-over">
        <Icon name="flag" size={40} tone="lavender" />
        <h1 className="nb-live-title">{t("live.over")}</h1>
        <p className="nb-muted">{t("live.overText")}</p>
        <div className="nb-live-controls">
          {role === "teacher" && (
            <button
              type="button"
              className="nb-btn nb-btn-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await link.open(startPage);
                setBusy(false);
              }}
            >
              {t("live.start")}
            </button>
          )}
          <Link href={t.href(role === "teacher" ? `/cards/${startPage}` : "/cards")} className="nb-btn nb-btn-soft">
            {t("live.back")}
          </Link>
        </div>
      </section>
    </main>
  );
}
