"use client";

import Link from "@/components/app/link";
import { useEffect, useRef, useState } from "react";

import { useApp, useNumbering, useT } from "@/components/app/app-data";
import { Clay } from "@/components/book/clay";
import { Seg } from "@/components/book/controls";
import { Icon } from "@/components/book/icon";
import { tokenVar } from "@/components/book/word";
import { active, NO_READER } from "@/modules/progress/local";
import { readDevice, useDevice, writeDevice } from "@/modules/progress/store";
import { askGoogle, GOOGLE_CLIENT, loadGoogle } from "@/components/app/google-id";
import { opening } from "@/components/app/opening";
import { safePath } from "@/modules/auth/redirect";
import { staffArea } from "./staff-area";
import { forgetTeachView } from "@/components/app/teach-view";
import { forgetClassStudents } from "@/components/screens/class-reading";

import { autoLink, autoPending, bringToDevice, syncProfile } from "./sync";

/**
 * The teacher or admin last seen signed in on this visit: the header shows them while the next screen asks again,
 * so moving between the book and the dashboard never shows a learner's header for a moment. Forgotten on signing out.
 */
let knownStaff: { name: string; roleKey: string; avatar?: string | null } | null = null;
export const lastStaff = () => knownStaff;
export const rememberStaff = (v: { name: string; roleKey: string; avatar?: string | null } | null) => {
  knownStaff = v;
};

/** How long signing out waits for the students' last reads to be saved before it goes on. */
const SAVE_WAIT_MS = 4000;

/**
 * Ends the signed-in session; the caller decides where to go next. On a teacher's or an admin's device, the students
 * saved in the account (class students and the teacher's own readers) are saved once more, and each one the account
 * took is taken off this device, so whoever uses it next does not see them; they come back when the teacher signs in
 * again. A student whose save did not go through in time (offline, say) stays, so no reading is lost. A learner's
 * own reader always stays.
 */
export const signOut = async () => {
  const staff = knownStaff !== null;
  knownStaff = null;
  forgetTeachView();
  forgetClassStudents();
  const kept = staff ? readDevice().profiles.filter((p) => p.room || p.link) : [];
  if (kept.length) {
    const saved = new Set<string>();
    const all = Promise.all(
      kept.map((p) =>
        syncProfile(p).then(
          (ok) => ok && saved.add(p.id),
          () => false,
        ),
      ),
    );
    await Promise.race([all, new Promise((done) => setTimeout(done, SAVE_WAIT_MS))]);
    const state = readDevice();
    const profiles = state.profiles.filter((p) => !saved.has(p.id));
    writeDevice({ ...state, profiles, activeId: saved.has(state.activeId ?? "") ? NO_READER : state.activeId });
  }
  return fetch("/api/v1/auth/session", { method: "DELETE" });
};
export type Methods = { email: boolean; local: boolean; social: string[]; student: boolean };

type Me = {
  viewer: { name: string; avatar?: string | null; roleKey: string; staff: boolean; teaches?: boolean; ownGroup?: string | null } | null;
  student: { id: string; claimedAt: string | null } | null;
  /** The learner's class, if any. */
  className?: string | null;
  methods: Methods;
};

export function useMe() {
  const [me, setMe] = useState<Me | null>(null);
  // False until the first answer (or failure) is in: null alone cannot tell a visitor from an account still asked.
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0);
  // Asked again when the active profile is kept in an account, so the page shows the account's reader.
  const linked = active(useDevice())?.link?.studentId ?? null;
  // The first ask shares the page's opening request; a reload or a newly kept profile asks on its own.
  const first = useRef(true);
  useEffect(() => {
    let live = true;
    const ask = first.current
      ? opening<Me>("me", "/api/v1/me")
      : fetch("/api/v1/me", { cache: "no-store" })
          .then((r) => (r.ok ? (r.json() as Promise<Me>) : null))
          .catch(() => null);
    first.current = false;
    void ask.then((d) => {
      if (!live) return;
      setMe(d);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [tick, linked]);
  return { me, ready, reload: () => setTick((n) => n + 1) };
}

/** Someone new: no account and no reader on this device. True until known otherwise, as the server draws the page. */
export function useNewcomer() {
  const { me } = useMe();
  const none = useDevice().profiles.length === 0;
  return none && !me?.viewer && !me?.student && !lastStaff();
}

/** The pages about the site itself, which a newcomer opens from the front page: they get its light header. */
export const ABOUT = /^\/[^/]+\/(?:credits|guide)(?:\/|$)/;

/** Which door someone came in by: a new account made at the student's or the parent's is theirs, any other a teacher's. */
export type As = "student" | "teacher" | "parent";

/** Email field that sends a one-time sign-in link (no password). */
function EmailSignIn({ next, as }: { next?: string; as: As }) {
  const { locale } = useApp();
  const t = useT();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    const r = await fetch("/api/v1/auth/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, locale: locale.code, next, as }),
    });
    setState(r.ok ? "sent" : "failed");
  };
  if (state === "sent")
    return (
      <p className="nb-band nb-m0" role="status">
        {t("account.sent", { email })}
      </p>
    );
  return (
    <form className="nb-stack nb-email-form" onSubmit={send}>
      <p className="nb-muted nb-m0">{t("account.emailIntro")}</p>
      <label className="nb-field">
        <span className="nb-label">{t("account.email")}</span>
        <input
          className="nb-input"
          type="email"
          dir="ltr"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      {state === "failed" && (
        <p className="nb-error nb-m0" role="alert">
          {t("account.sendFailed")}
        </p>
      )}
      <button type="submit" className="nb-btn nb-btn-ok" disabled={state === "sending"}>
        {state === "sending" ? t("account.sending") : t("account.send")}
      </button>
    </form>
  );
}

type Reason = "wrong" | "unconfirmed" | "taken" | "weak" | "failed";
const REASON_KEY: Record<Reason, string> = {
  wrong: "account.wrongPassword",
  unconfirmed: "account.unconfirmed",
  taken: "account.taken",
  weak: "account.weakPassword",
  failed: "account.sendFailed",
};

/** Email and password, to sign in or (`mode`) to create an account, which also asks for a name. */
function PasswordSignIn({
  mode,
  next,
  as,
  onSignedIn,
}: {
  mode: SignInMode;
  next?: string;
  as: As;
  onSignedIn: () => void;
}) {
  const { locale } = useApp();
  const t = useT();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<{ busy?: boolean; reason?: Reason; confirm?: boolean }>({});
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ busy: true });
    const r = await fetch("/api/v1/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, email, password, name: mode === "signUp" ? name : undefined, locale: locale.code, next, as }),
    });
    const d = (await r.json().catch(() => ({}))) as { signedIn?: boolean; detail?: { reason?: Reason } };
    if (r.ok && d.signedIn) return onSignedIn();
    setState(r.ok ? { confirm: true } : { reason: d.detail?.reason ?? (r.status === 400 ? "weak" : "failed") });
  };
  if (state.confirm)
    return (
      <p className="nb-band nb-m0" role="status">
        {t("account.confirm", { email })}
      </p>
    );
  return (
    <form className="nb-stack nb-email-form" onSubmit={send}>
      {mode === "signUp" && (
        <label className="nb-field">
          <span className="nb-label">{t("entry.name")}</span>
          <input
            className="nb-input"
            dir="auto"
            name="name"
            autoComplete="name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
      )}
      <label className="nb-field">
        <span className="nb-label">{t("account.email")}</span>
        <input
          className="nb-input"
          type="email"
          dir="ltr"
          name="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label className="nb-field">
        <span className="nb-label">{t("account.password")}</span>
        <input
          className="nb-input"
          type="password"
          dir="ltr"
          name="password"
          autoComplete={mode === "signIn" ? "current-password" : "new-password"}
          minLength={8}
          maxLength={72}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === "signUp" && <span className="nb-muted nb-small">{t("account.passwordHint")}</span>}
      </label>
      {state.reason && (
        <p className="nb-error nb-m0" role="alert">
          {t(REASON_KEY[state.reason])}
        </p>
      )}
      <button type="submit" className="nb-btn nb-btn-primary" disabled={state.busy}>
        {state.busy ? t("account.busy") : t(mode === "signIn" ? "account.signInAction" : "account.signUpAction")}
      </button>
    </form>
  );
}

/** How long Google's own button may take to come before the site's button, which needs no script, takes its place. */
const GOOGLE_WAIT = 4000;

/**
 * Google's own button: its window opens over the page and names this site. `onMissing` when it cannot be shown.
 * Google draws it, so its text is one of Google's own, in the page's language.
 */
function GoogleButton({
  text,
  next,
  as,
  onFailed,
  onMissing,
}: {
  text: "signin_with" | "signup_with" | "continue_with";
  next?: string;
  as: As;
  onFailed: () => void;
  onMissing: () => void;
}) {
  const { locale } = useApp();
  const box = useRef<HTMLDivElement>(null);
  // What to do with an answer, as it is when the button is pressed.
  const press = useRef(() => {});
  const missing = useRef(onMissing);
  useEffect(() => {
    missing.current = onMissing;
    press.current = () =>
      askGoogle({
        locale: locale.code,
        as,
        // A full load, as when a provider sends people back: the whole page then knows who is here.
        done: (d) => (d ? window.location.assign(safePath(next) ?? `/${locale.code}/cards`) : onFailed()),
      });
  });
  useEffect(() => {
    let gone = false;
    const late = setTimeout(() => missing.current(), GOOGLE_WAIT);
    void loadGoogle().then((api) => {
      if (gone) return;
      clearTimeout(late);
      if (!api || !box.current) return missing.current();
      box.current.replaceChildren();
      api.renderButton(box.current, {
        type: "standard",
        shape: "pill",
        size: "large",
        theme: "outline",
        text,
        locale: locale.code,
        // Google draws it 200 to 400 wide.
        width: Math.max(200, Math.min(400, Math.floor(box.current.clientWidth))),
        click_listener: () => press.current(),
      });
    });
    return () => {
      gone = true;
      clearTimeout(late);
    };
  }, [text, locale.code]);
  return <div ref={box} className="nb-google" />;
}

/**
 * Buttons for providers such as Google. Google's own button signs in without leaving the page; without its script or a
 * client id, the site's button opens the provider's page in this tab, which returns to /auth/callback.
 */
export function SocialSignIn({
  providers,
  next,
  as,
  label = (p) => `account.with.${p}`,
  text = "continue_with",
}: {
  providers: string[];
  next?: string;
  as: As;
  /** The button's text, by provider. */
  label?: (provider: string) => string;
  /** The same for Google's own button. */
  text?: "signin_with" | "signup_with" | "continue_with";
}) {
  const { locale } = useApp();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [own, setOwn] = useState(Boolean(GOOGLE_CLIENT));
  const go = async (provider: string) => {
    setBusy(true);
    setFailed(false);
    const r = await fetch("/api/v1/auth/oauth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider, locale: locale.code, next, as }),
    });
    const d = (await r.json().catch(() => ({}))) as { url?: string };
    if (r.ok && d.url) window.location.assign(d.url);
    else {
      setBusy(false);
      setFailed(true);
    }
  };
  return (
    <div className="nb-stack">
      {own && providers.includes("google") && (
        <GoogleButton
          text={text}
          next={next}
          as={as}
          onFailed={() => {
            // Say so, and offer the other way in.
            setFailed(true);
            setOwn(false);
          }}
          onMissing={() => setOwn(false)}
        />
      )}
      {providers.filter((p) => !(own && p === "google")).map((p) => (
        <button
          key={p}
          type="button"
          className={`nb-social nb-social-${p} nb-tr-state nb-tr-press`}
          disabled={busy}
          onClick={() => go(p)}
        >
          {/* The provider's own mark, as its brand rules require; the only logo outside the book's icon set. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/brand/${p}-g.svg`} alt="" width={20} height={20} />
          <span>{t(label(p))}</span>
        </button>
      ))}
      {failed && (
        <p className="nb-error nb-m0" role="alert">
          {t("account.failed")}
        </p>
      )}
    </div>
  );
}

export type SignInMode = "signIn" | "signUp";

/**
 * Every sign-in this site offers, for one door: signing in or a new account (two tabs), the providers first, then an
 * email with a password or, to sign in, with a one-time link.
 */
export function SignInForm({
  methods,
  mode,
  onMode,
  as,
  next,
  onSignedIn,
}: {
  methods: Methods;
  mode: SignInMode;
  /** Offers the other of the two beside this one; without it only `mode` is shown. */
  onMode?: (mode: SignInMode) => void;
  as: As;
  next?: string;
  onSignedIn: () => void;
}) {
  const t = useT();
  const [way, setWay] = useState<"password" | "link">("password");
  if (!methods.email) return null;
  const link = mode === "signIn" && way === "link";
  return (
    <div className="nb-stack nb-sign-in-form">
      {onMode && (
        <Seg
          wide
          label={t("entry.kind")}
          value={mode}
          onChange={onMode}
          options={[
            { value: "signUp", label: t("entry.newAccount") },
            { value: "signIn", label: t("account.signInAction") },
          ]}
        />
      )}
      {methods.social.length > 0 && (
        <>
          <SocialSignIn
            providers={methods.social}
            next={next}
            as={as}
            text={mode === "signUp" ? "signup_with" : "signin_with"}
            label={(p) => (mode === "signUp" ? `entry.newWith.${p}` : `account.with.${p}`)}
          />
          <p className="nb-or nb-m0" aria-hidden="true">
            <span>{t("account.or")}</span>
          </p>
        </>
      )}
      {link ? <EmailSignIn next={next} as={as} /> : <PasswordSignIn mode={mode} next={next} as={as} onSignedIn={onSignedIn} />}
      {mode === "signIn" && (
        <button type="button" className="nb-entry-link" onClick={() => setWay(link ? "password" : "link")}>
          {t(link ? "account.way.toPassword" : "account.way.toLink")}
        </button>
      )}
    </div>
  );
}

/**
 * The progress is on this device only, and the way to keep it in an account (the learner's home and their page).
 * `links` adds the two other ways in, once they are known to be open: a student's class code and the teacher's.
 */
export function SaveCard({ links }: { links?: { code: boolean; teacher: boolean } }) {
  const t = useT();
  return (
    <section className="nb-card nb-side-card nb-save-card" aria-labelledby="nb-side-save">
      <span className="nb-side-icon nb-side-icon-pink" aria-hidden="true">
        <Clay name="house" width={68} />
      </span>
      <span className="nb-side-text">
        <h2 id="nb-side-save" className="nb-h3 nb-m0">
          {t("home.saveTitle")}
        </h2>
        <span className="nb-muted nb-small">{t("home.saveText")}</span>
        <Link href={t.href("/sign-in?as=save")} className="nb-btn nb-btn-magenta nb-w-auto">
          {t("home.save")}
        </Link>
        {links?.code && <Link href={t.href("/sign-in?as=student")}>{t("student.link")}</Link>}
        {links?.teacher && <Link href={t.href("/sign-in?as=teacher")}>{t("profile.teacher")}</Link>}
      </span>
    </section>
  );
}

/** The profile page's account card: signed in, this device's profile saved in the account; else the way to it. */
export function AccountCard() {
  const t = useT();
  const { locale } = useApp();
  const nu = useNumbering();
  const { me, ready, reload } = useMe();
  const device = useDevice();
  const profile = active(device);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  // A teacher's or an admin's account keeps every reader of the device (see `keepAllReaders`); a learner's its own.
  const mine = Boolean(
    profile?.link && (me?.viewer?.staff || (me?.student && profile.link.studentId === me.student.id)),
  );
  const elsewhere = Boolean(profile?.link && me?.student && profile.link.studentId !== me.student.id);
  const run = async (job: () => Promise<boolean>) => {
    setState("busy");
    const ok = await job();
    setState(ok ? "idle" : "failed");
    reload();
  };
  // A learner who has just signed in keeps this reader in the account without a button (see `autoLink`).
  const auto = autoPending(me, profile);
  useEffect(() => {
    const job = autoLink(me, profile);
    if (!job) return;
    queueMicrotask(() => setState("busy"));
    void job.then((ok) => setState(ok ? "idle" : "failed"));
  }, [me, profile]);
  const time = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const leave = async () => {
    await signOut();
    reload();
  };
  if (!me?.viewer)
    return ready ? (
      <SaveCard links={{ code: me?.methods.student === true, teacher: me?.methods.email === true }} />
    ) : null;
  const sky = {
    "--fill": tokenVar("color.pill.sky.fill"),
    "--line": tokenVar("color.pill.sky.line"),
  } as React.CSSProperties;

  return (
    <section className="nb-band nb-anim-rise nb-account" style={sky}>
      <div className="nb-row">
        <Icon name="profile" size={36} tone="sky" />
        {/* A heading like the profile's other sections, so a screen reader can jump to it. */}
        <h2 className="nb-h3 nb-m0">
          {t("account.signedIn", { name: me.viewer.name })}
        </h2>
      </div>
      {mine && profile?.link ? (
        <div className="nb-stack">
          <p className="nb-row nb-m0" role="status">
            <Icon name="check" size={22} tone="lime" /> {t("account.autoOn", { name: profile.name })}
          </p>
          <p className="nb-muted nb-small nb-m0">
            {t("account.lastSaved", { time: time.format(new Date(profile.link.at)) })}
          </p>
          <button
            type="button"
            className="nb-btn nb-btn-soft nb-self-start nb-w-auto"
            disabled={state === "busy"}
            onClick={() => run(() => syncProfile(profile))}
          >
            {state === "busy" ? t("account.uploading") : t("account.syncNow")}
          </button>
        </div>
      ) : elsewhere ? (
        <p className="nb-muted nb-m0">{t("account.linkedElse", { name: profile?.name ?? "" })}</p>
      ) : auto ? (
        <p className="nb-muted nb-m0" role="status">
          {t("account.uploading")}
        </p>
      ) : profile ? (
        <>
          <p className="nb-muted nb-m0">{t("account.keepText")}</p>
          <button
            type="button"
            className="nb-btn nb-btn-ok"
            disabled={state === "busy"}
            onClick={() => run(() => syncProfile(profile))}
          >
            {state === "busy" ? t("account.uploading") : t("account.keep", { name: profile.name })}
          </button>
        </>
      ) : me.student ? (
        <button
          type="button"
          className="nb-btn nb-btn-ok"
          disabled={state === "busy"}
          onClick={() => run(() => bringToDevice(device))}
        >
          {state === "busy" ? t("account.uploading") : t("account.bring")}
        </button>
      ) : (
        <p className="nb-muted nb-m0">{t("account.noProfile")}</p>
      )}
      {state === "failed" && (
        <p className="nb-error nb-m0" role="alert">
          {t("account.uploadFailed")}
        </p>
      )}
      <div className="nb-row nb-row-btns">
        {me.viewer.staff && (
          <Link
            href={t.href(staffArea(me.viewer.roleKey).path)}
            className="nb-btn nb-btn-soft nb-w-auto"
          >
            {t(me.viewer.teaches === false ? "parent.title" : "account.toDashboard")}
          </Link>
        )}
        <button type="button" className="nb-btn nb-btn-quiet" onClick={leave}>
          {t("account.signOut")}
        </button>
      </div>
    </section>
  );
}
