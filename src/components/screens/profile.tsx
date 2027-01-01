"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { AccountCard, useMe } from "@/components/app/account";
import { useApp, useT } from "@/components/app/app-data";
import { PersonAvatars } from "@/components/app/avatar-picker";
import { useCompanion } from "@/components/app/farida";
import { Avatar } from "@/components/app/header";
import Link from "@/components/app/link";
import { SaveBook } from "@/components/app/offline";
import { opening } from "@/components/app/opening";
import { addProfile } from "@/components/app/profiles";
import { announce } from "@/components/app/announce";
import { deleteReader, renameReader } from "@/components/app/sync";
import { forgetClassStudents } from "@/components/screens/class-reading";
import { useReaderEdit } from "@/components/app/reader-settings";
import { Icon } from "@/components/book/icon";
import { PageHead } from "@/components/book/parts";
import { LinkCard } from "@/components/book/ui";
import { pillVars, tokenVar } from "@/components/book/word";
import { useStaffViewer } from "@/components/staff/reader-chip";
import { CHARACTERS, characterImage, COMPANION_SETTING } from "@/modules/characters";
import { active, addedSince, type LocalProfile } from "@/modules/progress/local";
import { skillLevelOf, unitsOf } from "@/modules/progress/skill";
import { useDevice, writeDevice } from "@/modules/progress/store";
import { shapes } from "@/modules/shapes/shapes";

import { LevelPanel, Medals } from "./achievements";
import { PracticeLinks } from "./practice-parts";
import { QuickSettings } from "./settings";

/** The readers shown before "All readers": more than this and a shared device's page starts with a wall of names. */
const READERS_SHOWN = 3;

/**
 * The reader's own page, as on the Profile board: who is reading, their level, medals and practice, and on the side
 * the account and the settings used most. The reader's name, picture and friend are changed on its second page.
 */
export function Profile() {
  const { catalog, lessons } = useApp();
  const t = useT();
  const router = useRouter();
  const device = useDevice();
  const me = active(device);
  const staff = useStaffViewer();
  const [allReaders, setAllReaders] = useState(false);
  // The one reading now is always among those shown; one name over the limit is shown rather than hidden behind a button.
  const many = device.profiles.length > READERS_SHOWN + 1;
  const first = device.profiles.slice(0, READERS_SHOWN);
  const few = me && !first.some((p) => p.id === me.id) ? [me, ...first.slice(0, -1)] : first;
  const readers = many && !allReaders ? few : device.profiles;
  const { me: account } = useMe();
  const inAccount = Boolean(account?.viewer && me?.link && account.student?.id === me.link.studentId);
  const levelNo = (p: LocalProfile) => skillLevelOf(unitsOf(lessons, p)).current.position;
  const album = Object.keys(me?.album ?? {}).length;
  const editHref = t.href("/profile?part=edit");
  const add = () => {
    addProfile(
      device,
      catalog,
      t("profile.defaultName"),
      undefined,
      catalog.avatarColors[device.profiles.length % catalog.avatarColors.length],
    );
    router.push(editHref);
  };
  const editLink = me && (
    <Link href={editHref} className="nb-btn nb-btn-soft nb-w-auto">
      <Icon name="pen" size={20} /> {t("profile.editMine")}
    </Link>
  );

  return (
    <main className="nb-page">
      {/* On a teacher's device this is the picked student's page, named so: the student is switched in the header. */}
      {staff && me ? (
        <PageHead bare title={t("nav.profileOf", { name: me.name })} side={editLink} />
      ) : (
        <section className="nb-readers" aria-labelledby="nb-readers-title">
          <h1 className="nb-h1 nb-m0" id="nb-readers-title">
            {t("profile.who")}
          </h1>
          {readers.map((p) => (
            <button
              key={p.id}
              type="button"
              className="nb-reader nb-tr-press"
              aria-pressed={p.id === me?.id}
              aria-label={t("profile.choose", { name: p.name })}
              onClick={() => writeDevice({ ...device, activeId: p.id })}
            >
              <Avatar profile={p} />
              <span>
                <b>{p.name}</b>
                <span>{t("profile.levelN", { n: t.num(levelNo(p)) })}</span>
              </span>
            </button>
          ))}
          {many && (
            <button
              type="button"
              className="nb-btn nb-btn-quiet nb-w-auto"
              aria-expanded={allReaders}
              onClick={() => setAllReaders(!allReaders)}
            >
              {allReaders ? t("profile.fewer") : t("profile.all", { n: t.num(device.profiles.length) })}
            </button>
          )}
          <button type="button" className="nb-reader nb-reader-add nb-tr-press" onClick={add}>
            + {t("profile.add")}
          </button>
          {editLink}
          <p className="nb-muted nb-small nb-m0">
            {inAccount && me ? t("profile.inAccount", { name: me.name }) : t("profile.local")}
          </p>
        </section>
      )}
      <div className="nb-cols nb-profile-cols">
        <div className="nb-col-main">
          <LevelPanel me={me} />
          <Medals
            me={me}
            title={t(staff ? "nav.badgesStaff" : "nav.badges")}
            side={<Link href={t.href("/badges")}>{t("badges.more")}</Link>}
          />
          <div className="nb-link-cards">
            <LinkCard
              href={t.href("/words?part=learned")}
              icon="album"
              tint="color.pill.yellow.fill"
              title={t("album.title")}
              hint={
                <>
                  {t("album.count", { n: album })} · {t("album.newCount", { n: me ? addedSince(me).length : 0 })}
                </>
              }
            />
            {shapes.pages[0] !== undefined && (
              <LinkCard
                href={t.href(`/cards/${shapes.pages[0]}/shapes`)}
                icon="text"
                tint="color.pill.pink.fill"
                title={t("shapes.title")}
                hint={t("profile.shapesHint")}
              />
            )}
          </div>
          <PracticeLinks label={t("words.practiceTitle")} of={staff} />
        </div>
        <aside className="nb-col-side" aria-label={t("profile.side")}>
          {/* A teacher signs out, and sets a student's settings, in their dashboard. */}
          {!staff && <AccountCard />}
          {!staff && <QuickSettings />}
          {staff && <SaveBook />}
        </aside>
      </div>
    </main>
  );
}

/** The reader's name, picture, colour and reading friend, and removing the reader from this device. */
export function ProfileEdit({ top }: { top: ReactNode }) {
  const { catalog } = useApp();
  const t = useT();
  const router = useRouter();
  const device = useDevice();
  const { me, edit, set } = useReaderEdit();
  const [confirm, setConfirm] = useState(false);
  const letters = catalog.avatars.filter((a) => a.kind === "letter" && a.value);
  // The children's person avatars (public/avatars), picked instead of a photo.
  const people = catalog.avatars.filter((a) => a.kind === "asset" && a.value).map((a) => a.value as string);
  const pictures = catalog.avatars.filter(
    (a) => a.kind === "icon" && a.value && (!a.unlockBadgeKey || me?.badges.includes(a.unlockBadgeKey)),
  );
  // A learner in an account names themselves only when no teacher does: the account's class teacher, if any
  // (undefined while it is asked). A profile kept on the device alone is always the learner's to name.
  const linked = Boolean(me?.link);
  const [classTeacher, setClassTeacher] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!linked) return;
    let live = true;
    void opening<{ student?: unknown; teacher?: string | null }>("me", "/api/v1/me").then(
      (d) => live && d?.student && setClassTeacher(d.teacher ?? null),
    );
    return () => {
      live = false;
    };
  }, [linked]);
  const keepsAll = useStaffViewer();
  // A teacher names their students, and a parent their children (not one linked from a class: see renameReader).
  const ownName = !linked || classTeacher === null || keepsAll;
  const friend = useCompanion();
  const [failed, setFailed] = useState(false);
  const remove = async () => {
    if (!me) return;
    // A teacher's student or a parent's child goes from the account too, or the next sync would bring them back.
    const kept = keepsAll ? (me.room?.studentId ?? me.link?.studentId) : undefined;
    if (kept) {
      setFailed(false);
      if (!(await deleteReader(kept))) return setFailed(true);
      forgetClassStudents();
      setConfirm(false);
      return router.push(t.href("/profile"));
    }
    const profiles = device.profiles.filter((p) => p.id !== me.id);
    writeDevice({ ...device, profiles, activeId: profiles[0]?.id ?? null });
    setConfirm(false);
    router.push(t.href("/profile"));
  };

  return (
    <main className="nb-page nb-narrow">
      {top}
      {me && (
        <section className="nb-card nb-anim-rise">
          <label className="nb-field">
            <span className="nb-label">{t("profile.name")}</span>
            {/* A profile kept in an account takes the account's name (what the teacher and the leaderboard show). */}
            <input
              className="nb-input"
              value={me.name}
              maxLength={keepsAll ? 40 : 24}
              readOnly={!ownName}
              aria-describedby={!ownName ? "nb-name-from-account" : undefined}
              onChange={(e) => edit((p) => ({ ...p, name: e.target.value }))}
              onBlur={(e) => {
                const name =
                  e.target.value.trim() || t("profile.defaultName");
                if (name !== e.target.value) edit((p) => ({ ...p, name }));
                // In an account with no teacher, the account takes the new name too (it wins at the next sync).
                const student = me.room?.studentId ?? me.link?.studentId;
                if (keepsAll && student)
                  void renameReader(student, name).then((ok) => {
                    if (!ok) announce(t("classes.failed"));
                    forgetClassStudents();
                  });
                else if (me.link)
                  void fetch("/api/v1/me", {
                    method: "PATCH",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ name }),
                  }).catch(() => {});
              }}
            />
            {!ownName && (
              <span id="nb-name-from-account" className="nb-muted">
                {t(
                  keepsAll
                    ? "profile.nameFromStaff"
                    : "profile.nameFromAccount",
                )}
              </span>
            )}
          </label>
          {people.length > 0 && (
            <div className="nb-field">
              <span className="nb-label">{t("avatar.yours")}</span>
              <PersonAvatars
                keys={people}
                value={me.avatar.kind === "asset" ? me.avatar.value : null}
                label={t("avatar.yours")}
                onPick={(k) =>
                  edit((p) => ({ ...p, avatar: { kind: "asset", value: k } }))
                }
              />
            </div>
          )}
          <div
            className="nb-field"
            role="radiogroup"
            aria-label={t("profile.letter")}
          >
            <span className="nb-label">{t("profile.letter")}</span>
            <div className="nb-letters">
              {letters.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  lang="ar"
                  className="nb-pick-letter nb-tr-state"
                  aria-checked={
                    me.avatar.kind === "letter" && me.avatar.value === a.value
                  }
                  onClick={() =>
                    edit((p) => ({
                      ...p,
                      avatar: { kind: "letter", value: a.value ?? "" },
                    }))
                  }
                >
                  {a.value}
                </button>
              ))}
              {pictures.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  className="nb-pick-letter nb-tr-state"
                  aria-label={
                    t.has(`avatar.icon.${a.value}`)
                      ? t(`avatar.icon.${a.value}`)
                      : (a.value ?? "")
                  }
                  aria-checked={
                    me.avatar.kind === "icon" && me.avatar.value === a.value
                  }
                  onClick={() =>
                    edit((p) => ({
                      ...p,
                      avatar: { kind: "icon", value: a.value ?? "" },
                    }))
                  }
                >
                  <Icon name={a.value ?? ""} size={28} />
                </button>
              ))}
            </div>
          </div>
          <div
            className="nb-field"
            role="radiogroup"
            aria-label={t("profile.color")}
          >
            <span className="nb-label">{t("profile.color")}</span>
            <div className="nb-swatches">
              {catalog.avatarColors.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  className="nb-swatch nb-tr-state"
                  aria-label={
                    t.has(`avatar.color.${c}`)
                      ? t(`avatar.color.${c}`)
                      : t("profile.colorN", { n: t.num(i + 1) })
                  }
                  aria-checked={me.colorTokenKey === c}
                  style={{ "--c": tokenVar(c) } as React.CSSProperties}
                  onClick={() => edit((p) => ({ ...p, colorTokenKey: c }))}
                />
              ))}
            </div>
          </div>
          <div
            className="nb-field"
            role="radiogroup"
            aria-label={t("profile.companion")}
          >
            <span className="nb-label">{t("profile.companion")}</span>
            <span className="nb-muted nb-small">
              {keepsAll && me
                ? t("profile.companionIntroOf", { name: me.name })
                : t("profile.companionIntro")}
            </span>
            <div className="nb-friends">
              {CHARACTERS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  role="radio"
                  className="nb-friend nb-tr-state"
                  aria-checked={friend.key === c.key}
                  style={pillVars(c.palette)}
                  onClick={() => set(COMPANION_SETTING, c.key)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture */}
                  <img
                    src={characterImage(c.key)}
                    alt=""
                    width={64}
                    height={64}
                  />
                  <span>{t(`companion.name.${c.key}`)}</span>
                </button>
              ))}
            </div>
          </div>
          {confirm ? (
            <div className="nb-band nb-band-danger">
              <b>{keepsAll ? t("teacher.confirmDelete", { name: me.name }) : t("profile.confirmRemove")}</b>
              {failed && (
                <p className="nb-error nb-m0" role="alert">
                  {t("classes.failed")}
                </p>
              )}
              <div className="nb-row nb-row-btns">
                <button
                  type="button"
                  className="nb-btn nb-btn-again"
                  onClick={() => void remove()}
                >
                  {t(keepsAll ? "teacher.delete" : "profile.remove")}
                </button>
                <button
                  type="button"
                  className="nb-btn nb-btn-quiet"
                  onClick={() => setConfirm(false)}
                >
                  {t("profile.cancel")}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="nb-btn nb-btn-quiet nb-self-start"
              onClick={() => setConfirm(true)}
            >
              {t(keepsAll ? "teacher.delete" : "profile.remove")}
            </button>
          )}
        </section>
      )}
    </main>
  );
}
