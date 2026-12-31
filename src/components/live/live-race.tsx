"use client";

import { useEffect, useState } from "react";

import { useT } from "@/components/app/app-data";
import { Seg, Stepper } from "@/components/book/controls";
import { Icon } from "@/components/book/icon";
import { Celebrate } from "@/components/book/celebrate";
import {
  endRace,
  fillTeams,
  holdClock,
  keepBest,
  openLobby,
  raceQuestion,
  type RaceSetup,
  setActivity,
  showResult,
  swapTeam,
} from "@/modules/live/moves";
import { elapsed, isTheirTurn, RACE, type LivePerson, type Race } from "@/modules/live/shared";

import { TeamCertificate } from "./live-cert";
import { Choices, Face, FullButton, SoundButton, type StageCtx, useClock, Word } from "./live-room";

const TEAM_PICTURE = ["/clay/dates.svg", "/clay/dove.svg"];

/**
 * The race (LiveRace board): set up on the teacher's screen, then a waiting room with the two teams, questions
 * against the clock, the score after each one, and the podium. Its points stay in the lesson.
 */
export function LiveRace({ ctx }: { ctx: StageCtx }) {
  const r = ctx.view.state.race;
  if (!r) return ctx.teacher ? <RaceSetupView ctx={ctx} /> : <Wait text="live.race.waitSetup" />;
  return (
    <div className="nb-live-race" data-phase={r.phase}>
      <div className="nb-live-race-top">
        <FullButton ctx={ctx} />
      </div>
      {r.phase === "lobby" && <Lobby ctx={ctx} r={r} />}
      {r.phase === "question" && <RaceQuestion ctx={ctx} r={r} />}
      {r.phase === "board" && <Board ctx={ctx} r={r} />}
      {r.phase === "podium" && <Podium ctx={ctx} r={r} />}
    </div>
  );
}

function Wait({ text }: { text: string }) {
  const t = useT();
  return (
    <div className="nb-live-away">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
      <img src="/clay/rocket.svg" alt="" />
      <h2>{t(text)}</h2>
    </div>
  );
}

/** Who races in this lesson: everyone online, or the chosen ones. */
const racersOf = (r: Race | null, people: LivePerson[]) =>
  r?.who ? people.filter((p) => r.who!.includes(p.id)) : people.filter((p) => p.online);

function RaceSetupView({ ctx }: { ctx: StageCtx }) {
  const t = useT();
  const { view, write, group } = ctx;
  const s = view.state;
  const [setup, setSetup] = useState<RaceSetup>({ who: "all", mode: "team", points: "right", kinds: "hear", count: 5, secs: 20 });
  const set = (more: Partial<RaceSetup>) => setSetup({ ...setup, ...more });
  const one = setup.who === "one";
  const pickOne = s.turn?.length === 1 ? s.turn : view.people.filter((p) => p.online).slice(0, 1).map((p) => p.id);
  const racers =
    setup.who === "all" ? view.people.filter((p) => p.online).map((p) => p.id) : setup.who === "group" ? group : pickOne;
  const hint = (key: string) => <span className="nb-muted nb-live-opt-hint">{t(`${key}.hint`)}</span>;
  const sum = one ? t("live.race.sum.one") : `${t(`live.race.sum.${setup.mode}`)} ${t(setup.who === "group" ? "live.race.sum.forGroup" : "live.race.sum.forAll")}`;
  const note = (one ? t("live.race.noteOne") : setup.mode === "team" ? t("live.race.noteTeam") : t("live.race.noteSolo")) + (setup.points === "speed" ? ` ${t("live.race.noteSpeed")}` : "");
  const whoKey = { all: "whoAll", group: "whoGroup", one: "whoOne" }[setup.who];
  const modeKey = one ? "alone" : setup.mode;
  return (
    <div className="nb-live-setup">
      <div className="nb-live-setup-form">
        <h2 className="nb-live-title">{t("live.race.setup")}</h2>
        <div className="nb-live-opt">
          <Seg
            label={t("live.race.who")}
            showLabel
            wide
            value={setup.who}
            onChange={(who) => set({ who })}
            options={(["all", "group", "one"] as const).map((v) => ({ value: v, label: t(`live.race.${{ all: "whoAll", group: "whoGroup", one: "whoOne" }[v]}`) }))}
          />
          {hint(`live.race.${whoKey}`)}
        </div>
        <div className="nb-live-opt">
          <Seg
            label={t("live.race.how")}
            showLabel
            wide
            value={one ? "solo" : setup.mode}
            onChange={(mode) => set({ mode })}
            options={one ? [{ value: "solo" as const, label: t("live.race.alone") }] : (["team", "solo"] as const).map((v) => ({ value: v, label: t(`live.race.${v}`) }))}
          />
          {hint(`live.race.${modeKey}`)}
        </div>
        <div className="nb-live-opt">
          <Seg
            label={t("live.race.points")}
            showLabel
            wide
            value={setup.points}
            onChange={(points) => set({ points })}
            options={(["right", "speed"] as const).map((v) => ({ value: v, label: t(`live.race.${v}`) }))}
          />
          {hint(`live.race.${setup.points}`)}
        </div>
        <div className="nb-live-opt">
          <Seg
            label={t("live.race.kinds")}
            showLabel
            wide
            value={setup.kinds}
            onChange={(kinds) => set({ kinds })}
            options={(["hear", "see", "mix"] as const).map((v) => ({ value: v, label: t(`live.race.${v}`) }))}
          />
          {hint(`live.race.${setup.kinds}`)}
        </div>
        <div className="nb-live-steppers">
          <Stepper
            label={t("live.race.count")}
            value={setup.count}
            onChange={(count) => set({ count })}
            min={RACE.count.min}
            max={RACE.count.max}
            step={RACE.count.step}
            format={t.num}
            lessLabel={t("stepper.less")}
            moreLabel={t("stepper.more")}
          />
          <Stepper
            label={t("live.race.secs")}
            value={setup.secs}
            onChange={(secs) => set({ secs })}
            min={RACE.secs.min}
            max={RACE.secs.max}
            step={RACE.secs.step}
            format={t.num}
            lessLabel={t("stepper.less")}
            moreLabel={t("stepper.more")}
          />
        </div>
      </div>
      <aside className="nb-live-setup-sum">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
        <img src="/clay/rocket.svg" alt="" />
        <h3>{sum}</h3>
        <p className="nb-muted">{note}</p>
        <p className="nb-muted">{t("live.race.facts", { count: t.num(setup.count), secs: t.num(setup.secs), page: t.num(s.page) })}</p>
        {racers.length === 0 && <p className="nb-live-hint">{t(setup.who === "all" ? "live.race.noneIn" : "live.race.pickGroup")}</p>}
        <button
          type="button"
          className="nb-btn nb-btn-red nb-btn-big"
          disabled={racers.length === 0}
          onClick={() => write(openLobby(s, setup, racers))}
        >
          {t("live.race.open")}
        </button>
        <button type="button" className="nb-btn nb-btn-quiet" onClick={() => write(setActivity(s, "card", ctx.ids))}>
          {t("live.race.back")}
        </button>
      </aside>
    </div>
  );
}

function Lobby({ ctx, r }: { ctx: StageCtx; r: Race }) {
  const t = useT();
  const { view, write, teacher, ids } = ctx;
  const s = view.state;
  const racers = racersOf(r, view.people);
  const inRoom = racers.filter((p) => p.online);
  // Those who come online after the room opened join the smaller team (on the teacher's screen only, who writes).
  const missing = r.mode === "team" && inRoom.some((p) => r.teams[p.id] === undefined);
  useEffect(() => {
    if (teacher && missing) write(fillTeams(s, inRoom.map((p) => p.id)));
  });
  const myTeam = view.me ? r.teams[view.me] : undefined;
  return (
    <div className="nb-live-lobby">
      <h2 className="nb-live-title nb-live-big">{teacher ? t("live.race.lobby") : t("live.race.lobbyS")}</h2>
      {r.mode === "team" ? (
        <div className="nb-live-teams">
          {[0, 1].map((team) => (
            <section key={team} className="nb-live-team" data-team={team}>
              <h3>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
                <img src={TEAM_PICTURE[team]} alt="" /> {t(`live.race.team${team}`)}
              </h3>
              <ul>
                {racers
                  .filter((p) => r.teams[p.id] === team)
                  .map((p) => (
                    <li key={p.id}>
                      {teacher ? (
                        <button
                          type="button"
                          className="nb-live-face-btn"
                          aria-label={t("live.race.swap", { name: p.name })}
                          title={t("live.race.swap", { name: p.name })}
                          onClick={() => write(swapTeam(s, p.id))}
                        >
                          <Face p={p} />
                        </button>
                      ) : (
                        <span title={p.name}>
                          <Face p={p} />
                        </span>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ul className="nb-live-faces nb-live-solo">
          {racers.map((p) => (
            <li key={p.id} title={p.name}>
              <Face p={p} />
            </li>
          ))}
        </ul>
      )}
      <p className="nb-live-hint">
        {teacher
          ? t("live.race.joined", { n: t.num(inRoom.length), total: t.num(racers.length || view.people.length) })
          : myTeam !== undefined
            ? t("live.race.youIn", { team: t(`live.race.team${myTeam}`) })
            : t("live.race.youSolo")}
      </p>
      {teacher && (
        <button type="button" className="nb-btn nb-btn-danger nb-btn-big" onClick={() => write(raceQuestion(s, ids))}>
          {t("live.race.start")}
        </button>
      )}
    </div>
  );
}

function RaceQuestion({ ctx, r }: { ctx: StageCtx; r: Race }) {
  const t = useT();
  const { view, write, teacher, words, link } = ctx;
  const s = view.state;
  const q = r.q!;
  const now = useClock(link, q.held === null);
  // Just asked on the teacher's screen, the question has no start time (at 0) until the server's reply starts its
  // clock: until then its whole time is left, so it does not end the moment it begins.
  const started = q.at > 0;
  const left = started ? Math.max(0, Math.ceil((r.secs * 1000 - elapsed(q, now)) / 1000)) : r.secs;
  const racers = racersOf(r, view.people).filter((p) => p.online);
  const answered = racers.filter((p) => p.answered).length;
  // Time up on the teacher's screen: the result shows by itself.
  const timeUp = teacher && started && left === 0 && q.held === null;
  useEffect(() => {
    if (timeUp) write(showResult(s));
  });
  const racing = view.me !== null && isTheirTurn(s, view.me);
  const sent = Boolean(view.mine);
  const ring = 2 * Math.PI * 36;
  return (
    <div className="nb-live-rq">
      <div className="nb-live-rq-head">
        <span className="nb-live-ring" role="timer" aria-label={q.held === null ? t("live.race.secsLeft", { n: t.num(left) }) : t("live.race.held")}>
          <svg viewBox="0 0 80 80" aria-hidden="true">
            <circle cx="40" cy="40" r="36" />
            <circle cx="40" cy="40" r="36" strokeDasharray={`${(ring * left) / r.secs} ${ring}`} />
          </svg>
          <b>{q.held === null ? t.num(left) : <Icon name="pause" size={24} />}</b>
        </span>
        <div>
          <span className="nb-muted">{t("live.race.qOf", { n: t.num(r.done.length + 1), total: t.num(r.count) })}</span>
          <h2>{q.kind === "hear" ? t("live.hear") : t("live.see")}</h2>
          {q.kind === "see" && (
            <p className="nb-live-target" lang="ar">
              {words.byId.get(q.right)?.segments.map((x) => x.text).join("")}
            </p>
          )}
          {q.kind === "hear" && !view.sound && (
            <p className="nb-live-hint">
              {teacher ? (
                <>
                  {t("live.readThis")} <Word w={words.byId.get(q.right)} size={28} />
                </>
              ) : (
                t("live.teacherReads")
              )}
            </p>
          )}
        </div>
        {q.kind === "hear" && <SoundButton src={view.sound} big />}
      </div>
      {!teacher && sent ? (
        <p className="nb-live-sent nb-anim-pop">
          <Icon name="check" size={26} tone="lime" /> {t("live.race.sent")}
        </p>
      ) : (
        <Choices
          items={q.items}
          words={words.byId}
          tally={null}
          picked={view.mine?.item ?? null}
          right={null}
          can={!teacher && racing && left > 0 && q.held === null}
          onPick={(item) => void link.send({ answer: { round: q.round, item } })}
        />
      )}
      {!teacher && !racing && <p className="nb-live-hint">{t("live.race.notYou")}</p>}
      {teacher && (
        <div className="nb-live-controls">
          <span className="nb-live-hint">{t("live.race.answered", { n: t.num(answered), total: t.num(racers.length) })}</span>
          <button type="button" className="nb-btn nb-btn-soft" onClick={() => write(holdClock(s))}>
            {q.held === null ? t("live.race.hold") : t("live.race.goOn")}
          </button>
          <button type="button" className="nb-btn nb-btn-primary" onClick={() => write(showResult(s))}>
            {t("live.race.show")}
          </button>
        </div>
      )}
    </div>
  );
}

function Board({ ctx, r }: { ctx: StageCtx; r: Race }) {
  const t = useT();
  const { view, write, teacher, words, ids } = ctx;
  const s = view.state;
  const b = view.board;
  const last = r.done[r.done.length - 1];
  const name = (id: string | null | undefined) => view.people.find((p) => p.id === id);
  const fast = name(b?.last?.fastest);
  const streak = b?.streak ? name(b.streak.id) : undefined;
  const lead = b && b.teams[0].points !== b.teams[1].points ? (b.teams[0].points > b.teams[1].points ? 0 : 1) : null;
  const most = Math.max(1, ...(b?.teams.map((x) => x.points) ?? [1]));
  const mine = b?.rows.find((x) => x.id === view.me);
  const myTeam = view.me ? r.teams[view.me] : undefined;
  return (
    <div className="nb-live-board">
      <span className="nb-live-steps" aria-hidden="true">
        {Array.from({ length: r.count }, (_, i) => (
          <i key={i} data-done={i < r.done.length ? "" : undefined} />
        ))}
      </span>
      <p className="nb-live-tag">{t("live.race.after", { n: t.num(r.done.length), total: t.num(r.count) })}</p>
      <div className="nb-live-rightword">
        <Icon name="check" size={30} colours={{ fill: "color.surface", line: "color.surface" }} />
        <div>
          <span>{t("live.race.rightWord")}</span>
          <Word w={words.byId.get(last?.right ?? "")} size={52} palette="mint" />
        </div>
        {b?.last && <b>{t("live.race.gotIt", { n: t.num(b.last.right), total: t.num(b.last.answered) })}</b>}
      </div>
      {!teacher && view.mine && (
        <p className="nb-live-mine" data-right={view.mine.right ? "" : undefined}>
          {view.mine.right
            ? myTeam !== undefined
              ? t("live.race.mineTeam", { n: t.num(mine?.gained ?? 1), team: t(`live.race.team${myTeam}`) })
              : t("live.race.mineRight", { n: t.num(mine?.gained ?? 1) })
            : t("live.race.mineMiss")}
        </p>
      )}
      {r.mode === "team" ? (
        <div className="nb-live-teams">
          {[0, 1].map((team) => (
            <section key={team} className="nb-live-team" data-team={team} data-lead={lead === team ? "" : undefined}>
              {lead === team && <span className="nb-live-ahead">{t("live.race.ahead")}</span>}
              <h3>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
                <img src={TEAM_PICTURE[team]} alt="" /> {t(`live.race.team${team}`)}
                <b>{b ? t("live.race.pts", { n: b.teams[team].points }) : "…"}</b>
              </h3>
              <span className="nb-live-meter" aria-hidden="true">
                <i style={{ inlineSize: `${((b?.teams[team].points ?? 0) / most) * 100}%` }} />
              </span>
              <span className="nb-muted">{b ? t("live.race.gained", { n: t.num(b.teams[team].gained) }) : "\u00a0"}</span>
            </section>
          ))}
        </div>
      ) : (
        b && (
          <ol className="nb-live-top">
            {b.rows.slice(0, 5).map((x) => {
              const p = name(x.id);
              return (
                p && (
                  <li key={x.id}>
                    <Face p={p} /> <b>{p.name}</b> <span>{t("live.race.pts", { n: x.points })}</span>
                  </li>
                )
              );
            })}
          </ol>
        )
      )}
      <div className="nb-live-stars">
        {fast && (
          <p>
            <Face p={fast} />
            <span>
              <span className="nb-muted">{t("live.race.fastest")}</span>
              <b>{fast.name}</b>
            </span>
          </p>
        )}
        {streak && b?.streak && (
          <p>
            <Face p={streak} />
            <span>
              <span className="nb-muted">{t("live.race.streak", { n: t.num(b.streak.n) })}</span>
              <b>{streak.name}</b>
            </span>
          </p>
        )}
      </div>
      {teacher && (
        <div className="nb-live-controls">
          {r.done.length < r.count && (
            <button type="button" className="nb-btn nb-btn-primary nb-btn-big" onClick={() => write(raceQuestion(s, ids))}>
              {t("live.race.next")}
            </button>
          )}
          <button type="button" className="nb-btn nb-btn-soft" onClick={() => write(endRace(s))}>
            {t("live.race.end")}
          </button>
        </div>
      )}
    </div>
  );
}

function Podium({ ctx, r }: { ctx: StageCtx; r: Race }) {
  const t = useT();
  const { view, write, teacher } = ctx;
  const s = view.state;
  const b = view.board;
  const name = (id: string) => view.people.find((p) => p.id === id);
  const lead = b && b.teams[0].points !== b.teams[1].points ? (b.teams[0].points > b.teams[1].points ? 0 : 1) : null;
  const top = (b?.rows ?? []).slice(0, 3);
  // The podium's steps: second, first, third.
  const steps = [top[1], top[0], top[2]].map((x, i) => x && { ...x, place: [2, 1, 3][i] });
  const one = r.who?.length === 1 ? r.who[0] : null;
  const best = one ? s.best[one] : undefined;
  const [cert, setCert] = useState(false);
  const winners =
    r.mode === "team" && lead !== null
      ? Object.entries(r.teams).flatMap(([id, k]) => (k === lead && name(id) ? [name(id)!.name] : []))
      : [];
  return (
    <div className="nb-live-podium">
      <Celebrate burst={r.done.length} />
      <h2 className="nb-live-title nb-live-big">
        {r.mode === "team"
          ? lead === null
            ? b && t("live.race.tie")
            : t("live.race.won", { team: t(`live.race.team${lead}`) })
          : t("live.race.champs")}
      </h2>
      <ol className="nb-live-steps-podium">
        {steps.map(
          (x) =>
            x &&
            name(x.id) && (
              <li key={x.id} data-place={x.place} aria-label={t("live.race.place", { n: t.num(x.place) })}>
                <Face p={name(x.id)!} />
                <b>{name(x.id)!.name}</b>
                <span className="nb-live-step">{t.num(x.place)}</span>
              </li>
            ),
        )}
      </ol>
      {one && teacher && best !== undefined && <p className="nb-live-hint">{t("live.race.best", { n: t.num(best) })}</p>}
      <p className="nb-muted">{t("live.race.everyone")}</p>
      {teacher && (
        <div className="nb-live-controls">
          <button type="button" className="nb-btn nb-btn-primary nb-btn-big" onClick={() => write({ ...keepBest(s, b), race: null })}>
            {t("live.race.again")}
          </button>
          <button type="button" className="nb-btn nb-btn-soft" onClick={() => write(setActivity(keepBest(s, b), "card", ctx.ids))}>
            {t("live.race.back")}
          </button>
          {winners.length > 0 && (
            <button type="button" className="nb-btn nb-btn-soft" onClick={() => setCert(true)}>
              <Icon name="certificate" size={22} tone="yellow" /> {t("live.race.print")}
            </button>
          )}
        </div>
      )}
      {cert && lead !== null && (
        <TeamCertificate
          team={t(`live.race.team${lead}`)}
          members={winners}
          page={s.page}
          teacher={view.teacher}
          onClose={() => setCert(false)}
        />
      )}
    </div>
  );
}
