"use client";

import { keepLanguage } from "@/components/app/lang-switch";
import { PageHead } from "@/components/book/parts";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/app/link";

import { useMe } from "@/components/app/account";
import { useApp, useT } from "@/components/app/app-data";
import { SaveBook } from "@/components/app/offline";
import { useReaderEdit } from "@/components/app/reader-settings";
import { useLockedSettings, useSetting } from "@/components/app/sound";
import { Clay } from "@/components/book/clay";
import { Seg, Switch } from "@/components/book/controls";
import { Icon } from "@/components/book/icon";
import { playCue, sounds } from "@/modules/sound/cues";

/** Volume steps offered (percent). */
const VOLUMES = [25, 50, 80, 100];
/** Seconds offered for a speed card; a class or platform value outside these is added to the list. */
const SPEED_SECONDS = [10, 15, 20, 30];

/**
 * Every setting a learner may change for themselves on this device. "Back to the original settings" takes
 * these out of the profile, so the class's or the platform's values apply again. The reading companion is the
 * learner's own choice on the profile page and is kept.
 */
export const LEARNER_SETTINGS = [
  "colours",
  "lessMotion",
  "display.themeMode",
  "display.fontScale",
  "display.numerals",
  "display.spacing",
  "display.highContrast",
  "display.colourCues",
  "lesson.speedTimer",
  "lesson.speedTimerSeconds",
  "lesson.sessionLength",
  "games.breaksEnabled",
  "lesson.remediationDrillMode",
  "gamification.hideScores",
  "sound.enabled",
  "sound.volume",
] as const;

type Option = { value: string; label: string };

/** The four settings changed most, on the reader's own page, with the way to all of them. */
export function QuickSettings() {
  const t = useT();
  const locked = useLockedSettings();
  const { me, set } = useReaderEdit();
  const soundOn = useSetting<boolean>("sound.enabled", true) !== false;
  const volume = Number(useSetting("sound.volume", 80));
  const dark = useSetting<string>("display.themeMode", "light") === "dark";
  const scale = useSetting<string>("display.fontScale", "normal");
  // What the teacher locked for the class is not offered here; the settings page says so beside it.
  const rows = [
    {
      key: "sound.enabled",
      label: t("quick.sound"),
      on: soundOn,
      flip: (v: boolean) => {
        set("sound.enabled", v);
        if (v) playCue(sounds, "tap", volume);
      },
    },
    {
      key: "display.themeMode",
      label: t("quick.dark"),
      on: dark,
      flip: (v: boolean) => set("display.themeMode", v ? "dark" : "light"),
    },
    {
      key: "lessMotion",
      label: t("quick.motion"),
      on: me?.settings.lessMotion !== true,
      flip: (v: boolean) => set("lessMotion", !v),
    },
    {
      key: "display.fontScale",
      label: t("quick.large"),
      on: scale !== "normal",
      flip: (v: boolean) => set("display.fontScale", v ? "large" : "normal"),
    },
  ].filter((r) => !locked.includes(r.key));
  return (
    <section className="nb-card nb-quick" aria-labelledby="nb-quick-title">
      <div className="nb-spread">
        <h2 className="nb-h3 nb-m0" id="nb-quick-title">
          {t("quick.title")}
        </h2>
        <Link href={t.href("/profile?part=settings")}>{t("quick.all")}</Link>
      </div>
      {rows.map((r) => (
        <Switch key={r.key} label={r.label} checked={r.on} onChange={r.flip} />
      ))}
    </section>
  );
}

/**
 * The reader's settings, as on the SSettings board: the look, reading, the lesson and its review, sound, the
 * language and this device, for the active reader. One step `back` from their own page; `inside` a parent's area
 * (the PSettings board) they are a page of its menu.
 */
export function LearnerSettings({ back, inside = false }: { back?: { href: string; label: string }; inside?: boolean }) {
  const t = useT();
  const { locale, locales } = useApp();
  const { me, edit, set: put } = useReaderEdit();
  const locked = useLockedSettings();
  const staff = useMe().me?.viewer?.teaches === true;
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const resetBtn = useRef<HTMLButtonElement>(null);
  // Focus goes back to "Back to the original settings" once its question closes (answered or cancelled).
  const wasAsking = useRef(false);
  useEffect(() => {
    if (wasAsking.current && !confirm) resetBtn.current?.focus();
    wasAsking.current = confirm;
  }, [confirm]);
  const set = (key: string, value: unknown) => {
    setDone(false);
    put(key, value);
  };
  const reset = () => {
    edit((p) => ({
      ...p,
      settings: Object.fromEntries(
        Object.entries(p.settings).filter(([k]) => !(LEARNER_SETTINGS as readonly string[]).includes(k)),
      ),
    }));
    setConfirm(false);
    setDone(true);
  };

  const colours = me?.settings.colours !== false;
  const lessMotion = me?.settings.lessMotion === true;
  const dark = useSetting<string>("display.themeMode", "light") === "dark";
  const fontScale = useSetting<string>("display.fontScale", "normal");
  const numerals = useSetting<string>("display.numerals", "locale");
  const spacing = useSetting<string>("display.spacing", "normal");
  const highContrast = useSetting<boolean>("display.highContrast", false) === true;
  const colourCues = useSetting<boolean>("display.colourCues", false) === true;
  // The speed challenge's countdown; off for a child who needs more time (a screen reader user, say).
  const speedOn = useSetting<boolean>("lesson.speedTimer", true) !== false;
  const speedSeconds = Number(useSetting("lesson.speedTimerSeconds", 10));
  const sessionLength = String(useSetting("lesson.sessionLength", "all"));
  const breaksOn = useSetting<boolean>("games.breaksEnabled", true) !== false;
  const review = useSetting<string>("lesson.remediationDrillMode", "loop");
  const hideScores = useSetting<boolean>("gamification.hideScores", false) === true;
  const soundOn = useSetting<boolean>("sound.enabled", true) !== false;
  const volume = Number(useSetting("sound.volume", 80));

  /** A setting the teacher locked for the class: its value, said as set by the teacher, with no control. */
  const lockedRow = (label: string, value: string) => (
    <p className="nb-setting-locked nb-m0">
      <span className="nb-label">{label}</span>
      <span>
        <Icon name="lock" size={18} tone="gray" /> {value} · {t("settings.lockedByTeacher")}
      </span>
    </p>
  );
  const choice = (
    key: string,
    label: string,
    value: string,
    options: Option[],
    onChange = (v: string) => set(key, v),
  ) =>
    locked.includes(key) ? (
      lockedRow(label, options.find((o) => o.value === value)?.label ?? value)
    ) : (
      <Seg showLabel wide label={label} value={value} onChange={onChange} options={options} />
    );
  const toggle = (
    key: string,
    label: string,
    checked: boolean,
    hint?: string,
    onChange = (v: boolean) => set(key, v),
  ) =>
    locked.includes(key) ? (
      lockedRow(label, t(checked ? "settings.on" : "settings.off"))
    ) : (
      <Switch label={label} hint={hint} checked={checked} onChange={onChange} />
    );
  const opts = (values: string[]) => values.map((v) => ({ value: v, label: t(`option.${v}`) }));

  // The area's frame has the page's <main> already.
  const Tag = inside ? "div" : "main";
  const seconds = [...new Set([...SPEED_SECONDS, speedSeconds])].sort((a, b) => a - b);
  const volumes = [...new Set([...VOLUMES, volume])].sort((a, b) => a - b);
  return (
    <Tag className={inside ? "nb-stack-lg" : "nb-page"}>
      <PageHead
        bare
        back={back}
        title={me ? t("settings.title", { name: me.name }) : t("nav.settings")}
        intro={t(me ? "settings.intro" : "settings.introDevice")}
      />
      {locked.length > 0 && <p className="nb-muted nb-m0">{t("settings.someLocked")}</p>}
      {staff && (
        <p className="nb-m0">
          {t("settings.forTeacher")} <Link href={t.href("/teacher/settings")}>{t("settings.teacherLink")}</Link>
        </p>
      )}
      <div className="nb-settings-grid">
        <section className="nb-card nb-anim-rise" aria-labelledby="nb-set-display">
          <h2 className="nb-h2" id="nb-set-display">
            {t("profile.theme")}
          </h2>
          {locked.includes("display.themeMode") ? (
            lockedRow(t("profile.theme"), t(dark ? "profile.themeDark" : "profile.themeLight"))
          ) : (
            <div className="nb-looks" role="group" aria-labelledby="nb-set-display">
              {(["light", "dark"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  className="nb-look nb-tr-press"
                  aria-pressed={dark === (v === "dark")}
                  onClick={() => set("display.themeMode", v)}
                >
                  <Clay name={v === "dark" ? "look-dark" : "look-light"} width={200} height={90} />
                  <span>{t(v === "dark" ? "profile.themeDark" : "profile.themeLight")}</span>
                </button>
              ))}
            </div>
          )}
          {toggle("lessMotion", t("profile.lessMotion"), lessMotion, t("settings.hint.motion"))}
        </section>
        <section className="nb-card nb-anim-rise" aria-labelledby="nb-set-read">
          <h2 className="nb-h2" id="nb-set-read">
            {t("settings.groupReading")}
          </h2>
          {choice("display.fontScale", t("setting.display.fontScale"), fontScale, opts(["normal", "large", "xlarge"]))}
          <p className="nb-read-sample nb-book-text nb-m0" lang="ar" dir="rtl" aria-hidden="true">
            {t("settings.sample")
              .split(" ")
              .map((x, i) => (
                <span key={i}>{x}</span>
              ))}
          </p>
          {choice("display.spacing", t("setting.display.spacing"), spacing, opts(["normal", "wide"]))}
          {choice("display.numerals", t("setting.display.numerals"), numerals, opts(["locale", "arab", "latn"]))}
          {toggle("display.highContrast", t("setting.display.highContrast"), highContrast, t("settings.hint.contrast"))}
          {toggle("colours", t("profile.colours"), colours, t("settings.hint.colours"))}
          {toggle("display.colourCues", t("profile.colourCues"), colourCues)}
        </section>
        <section className="nb-card nb-anim-rise" aria-labelledby="nb-set-lesson">
          <h2 className="nb-h2" id="nb-set-lesson">
            {t("settings.groupLesson")}
          </h2>
          {choice("lesson.sessionLength", t("setting.lesson.sessionLength"), sessionLength, opts(["all", "10", "20"]))}
          {toggle("lesson.speedTimer", t("profile.speedTimer"), speedOn, t("settings.hint.speed"))}
          {speedOn &&
            choice(
              "lesson.speedTimerSeconds",
              t("settings.speedSeconds"),
              String(speedSeconds),
              seconds.map((n) => ({ value: String(n), label: t("settings.secondsN", { n: t.num(n) }) })),
              (v) => set("lesson.speedTimerSeconds", Number(v)),
            )}
          {toggle("games.breaksEnabled", t("setting.games.breaksEnabled"), breaksOn)}
          {choice(
            "lesson.remediationDrillMode",
            t("setting.lesson.remediationDrillMode"),
            review,
            opts(["loop", "single_pass", "instant_repeat"]),
          )}
          {toggle("gamification.hideScores", t("setting.gamification.hideScores"), hideScores)}
        </section>
        <section className="nb-card nb-anim-rise" aria-labelledby="nb-set-sound">
          <h2 className="nb-h2" id="nb-set-sound">
            {t("settings.groupSound")}
          </h2>
          {toggle("sound.enabled", t("profile.sound"), soundOn, t("settings.hint.sound"), (v) => {
            set("sound.enabled", v);
            if (v) playCue(sounds, "tap", volume);
          })}
          {soundOn && (
            <Seg
              showLabel
              wide
              label={t("profile.volume")}
              value={String(volume)}
              onChange={(v) => {
                set("sound.volume", Number(v));
                playCue(sounds, "correct", Number(v));
              }}
              options={volumes.map((n) => ({ value: String(n), label: t.pct(n / 100) }))}
            />
          )}
        </section>
        <section className="nb-card nb-anim-rise" aria-labelledby="nb-set-device">
          <h2 className="nb-h2" id="nb-set-device">
            {t("settings.groupDevice")}
          </h2>
          <Seg
            showLabel
            wide
            label={t("settings.language")}
            value={locale.code}
            options={locales.map((l) => ({ value: l.code, label: l.name }))}
            onChange={(code) => {
              keepLanguage(code);
              router.push(inside ? `/${code}/parent/settings` : `/${code}/profile?part=settings`);
            }}
          />
          <SaveBook inside />
        </section>
      </div>
      <section className="nb-card nb-anim-rise" aria-labelledby="nb-set-reset">
        <h2 className="nb-h2" id="nb-set-reset">
          {t("settings.reset")}
        </h2>
        <p className="nb-muted nb-m0">{t("settings.resetIntro")}</p>
        {confirm ? (
          <div className="nb-band nb-band-danger">
            <b>{t("settings.resetConfirm", { name: me?.name ?? "" })}</b>
            <div className="nb-row nb-row-btns">
              <button type="button" className="nb-btn nb-btn-again" onClick={reset} autoFocus>
                {t("settings.reset")}
              </button>
              <button type="button" className="nb-btn nb-btn-quiet" onClick={() => setConfirm(false)}>
                {t("profile.cancel")}
              </button>
            </div>
          </div>
        ) : (
          <button
            ref={resetBtn}
            type="button"
            className="nb-btn nb-btn-quiet nb-w-auto nb-self-start"
            onClick={() => {
              setDone(false);
              setConfirm(true);
            }}
          >
            <Icon name="undo" size={20} /> {t("settings.reset")}
          </button>
        )}
        <p className="nb-m0" role="status">
          {done ? t("settings.resetDone") : ""}
        </p>
      </section>
    </Tag>
  );
}
