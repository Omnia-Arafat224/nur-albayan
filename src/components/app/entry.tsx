"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import Link from "@/components/app/link";
import {
  type As,
  type Methods,
  type SignInMode,
  SignInForm,
  SocialSignIn,
} from "@/components/app/account";
import { useApp, useT } from "@/components/app/app-data";
import { PersonAvatars } from "@/components/app/avatar-picker";
import { Avatar } from "@/components/app/header";
import { staffArea } from "@/components/app/staff-area";
import { addProfile } from "@/components/app/profiles";
import { bringToDevice } from "@/components/app/sync";
import { Clay, type ClayName } from "@/components/book/clay";
import { PinInput, Seg } from "@/components/book/controls";
import { Dialog } from "@/components/book/dialog";
import { Shower } from "@/components/book/effect";
import { Icon } from "@/components/book/icon";
import { Button } from "@/components/book/ui";
import { tokenVar } from "@/components/book/word";
import { initialOf } from "@/lib/initial";
import { active, type LocalProfile } from "@/modules/progress/local";
import { readDevice } from "@/modules/progress/store";

const ARROW = { fill: "color.purple.deep", line: "color.purple.deep" };

/** The windows of the way in, one at a time: who is here, then that door's own. */
export type EntryStep =
  | "login"
  | "who"
  | "how"
  | "join"
  | "name"
  | "save"
  | "email"
  | "teacher"
  | "parent"
  | "level"
  | "loginTeacher"
  | "loginParent";

/** A sample account to sign in as, offered on the local database only. */
export type SamplePerson = { id: string; name: string; roleKey: string };

export type EntryProps = {
  methods: Methods;
  people: SamplePerson[];
  /** Whether the lessons are open without an account (guests.lessons); closed, every way in ends in signing in. */
  guests: boolean;
  /** Where the visitor was going when a closed section sent them here; they go on to it afterwards. */
  next?: string;
  /** Why they were sent here: the section needs an account, the account may not open it, or signing in failed. */
  notice?: "needed" | "denied" | "failed";
};

/**
 * The way into the site, all in small windows over the front page (the Landing board). Signing in (`login`) is one
 * window for everyone with an account, a student's apart from a teacher's and a parent's; a new account starts at "Who
 * are you?" with its three doors. A student joins their class (code, username, PIN) or reads on their own (a name and an avatar, then where to
 * keep the progress); a teacher and a parent sign in or make an account. Looking around without any of it is
 * offered while the administrator leaves the lessons open to visitors.
 */
export function Entry({
  step,
  go,
  methods,
  people,
  guests,
  next,
  notice,
}: EntryProps & { step: EntryStep; go: (step: EntryStep | null) => void }) {
  const { catalog } = useApp();
  const t = useT();
  const router = useRouter();
  // Whose reader is being added in the name window: the visitor's own, or a parent's child.
  const [forChild, setForChild] = useState(false);
  // Whether the class card was asked for from the sign-in window, to step back to it.
  const [fromLogin, setFromLogin] = useState(true);
  const close = () => go(null);
  const enter = (path: string) => {
    router.push(next ?? t.href(path));
    router.refresh();
  };
  const said = notice && (
    <p
      className={`nb-band nb-m0${notice === "needed" ? "" : " nb-band-danger"}`}
      role="status"
    >
      {t(
        notice === "needed"
          ? "signIn.needed"
          : notice === "denied"
            ? "signIn.denied"
            : "account.failed",
      )}
    </p>
  );
  const canSave = methods.social.length > 0 || methods.email;

  if (step === "login" || step === "loginTeacher" || step === "loginParent")
    return (
      <LoginStep
        key={step}
        first={
          step === "loginTeacher"
            ? "teacher"
            : step === "loginParent"
              ? "parent"
              : "student"
        }
        methods={methods}
        people={people}
        next={next}
        notice={said}
        onClose={close}
        onCard={() => {
          setFromLogin(true);
          go("join");
        }}
        onNew={() => go("who")}
        onSignedIn={(door, roleKey) =>
          enter(door === "student" ? "/cards" : staffArea(roleKey ?? door).path)
        }
      />
    );

  if (step === "who")
    return (
      <Dialog key="who" title={t("entry.who")} wide onClose={close}>
        <p className="nb-muted nb-m0">{t("entry.whoText")}</p>
        {said}
        <div className="nb-doors">
          <Door
            pic="who-student"
            tone="lavender"
            name="student"
            onClick={() => go("how")}
          />
          <Door
            pic="who-teacher"
            tone="mint"
            name="teacher"
            onClick={() => go("teacher")}
          />
          <Door
            pic="who-parents"
            tone="pink"
            name="parent"
            onClick={() => go("parent")}
          />
        </div>
        <button
          type="button"
          className="nb-entry-link"
          onClick={() => go("login")}
        >
          {t("entry.haveAccount")}
        </button>
        {guests && (
          <Link href={t.href("/cards")} className="nb-entry-link">
            {t("entry.skip")} <Icon name="forward" size={18} colours={ARROW} />
          </Link>
        )}
      </Dialog>
    );

  if (step === "how")
    return (
      <Dialog
        key="how"
        title={t("entry.how")}
        art={<Clay name="who-student" width={88} />}
        back={() => go("who")}
        onClose={close}
      >
        {methods.student && (
          <button
            type="button"
            className="nb-way nb-tr-press"
            onClick={() => {
              setFromLogin(false);
              go("join");
            }}
          >
            <Clay name="house" width={56} />
            <span className="nb-way-text">
              <b>{t("entry.inClass")}</b>
              <span>{t("entry.inClassText")}</span>
            </span>
            <Icon name="forward" size={22} colours={ARROW} />
          </button>
        )}
        <div className="nb-way nb-way-box">
          <Clay name="rocket" width={56} />
          <span className="nb-way-text">
            <b>{t("entry.alone")}</b>
            <span>{t(guests ? "entry.aloneText" : "entry.aloneSignIn")}</span>
          </span>
          <div className="nb-way-do">
            {guests && (
              <Button
                kind="yellow"
                onClick={() => {
                  setForChild(false);
                  go("name");
                }}
              >
                {t("entry.noAccount")}
              </Button>
            )}
            {methods.social.length > 0 && (
              <SocialSignIn
                providers={methods.social}
                as="student"
                next={next ?? t.href("/cards")}
                label={(p) => `entry.with.${p}`}
              />
            )}
            {!guests && methods.email && (
              <Button kind="soft" onClick={() => go("email")}>
                {t("entry.byEmail")}
              </Button>
            )}
          </div>
        </div>
      </Dialog>
    );

  if (step === "join")
    return (
      <Join
        back={() => go(fromLogin ? "login" : "how")}
        onClose={close}
        enter={() => enter("/cards")}
      />
    );

  if (step === "name")
    return (
      <NameStep
        forChild={forChild}
        back={() => go(forChild ? "parent" : "how")}
        onClose={close}
        onDone={(name, avatar) => {
          const device = readDevice();
          const colours = catalog.avatarColors;
          addProfile(
            device,
            catalog,
            name,
            avatar,
            colours[device.profiles.length % Math.max(1, colours.length)],
          );
          if (canSave) go("save");
          else enter("/cards");
        }}
      />
    );

  if (step === "save") {
    // Kept as the child's own account, or as the parent's, which keeps every reader of theirs.
    const as: As = forChild ? "parent" : "student";
    const mine = active(readDevice());
    return (
      <Dialog
        key="save"
        title={t(forChild ? "entry.saveChildren" : "entry.save")}
        onClose={close}
      >
        {said}
        {canSave && (
          <div className="nb-way nb-way-box nb-way-best">
            <Clay name="rocket" width={56} />
            <span className="nb-way-text">
              <span className="nb-way-tag">{t("entry.suggested")}</span>
              <b>{t("entry.inAccount")}</b>
              <span>
                {t(
                  forChild ? "entry.inAccountChildren" : "entry.inAccountText",
                )}
              </span>
            </span>
            <div className="nb-way-do nb-way-do-one">
              {methods.social.length > 0 && (
                <SocialSignIn
                  providers={methods.social}
                  as={as}
                  next={next ?? t.href(forChild ? "/parent" : "/cards")}
                  label={(p) => `entry.either.${p}`}
                />
              )}
              {methods.email && (
                <Button
                  kind="soft"
                  onClick={() => go(forChild ? "parent" : "email")}
                >
                  {t("entry.byEmail")}
                </Button>
              )}
            </div>
          </div>
        )}
        {guests && (
          <button
            type="button"
            className="nb-way nb-tr-press"
            onClick={() => (mine ? enter("/cards") : go("name"))}
          >
            <Clay name="house" width={56} />
            <span className="nb-way-text">
              <b>{t("entry.device")}</b>
              <span>{t("entry.deviceText")}</span>
            </span>
            <Icon name="forward" size={22} colours={ARROW} />
          </button>
        )}
      </Dialog>
    );
  }

  if (step === "level") return <LevelStep skip={guests} onClose={close} />;

  return (
    <SignInStep
      key={step}
      door={step}
      methods={methods}
      people={people.filter((p) =>
        step === "teacher" ? p.roleKey !== "parent" : step === p.roleKey,
      )}
      next={next}
      notice={said}
      back={() => go(step === "email" ? (guests ? "save" : "how") : "who")}
      onClose={close}
      onSignedIn={(roleKey) =>
        enter(step === "email" ? "/cards" : staffArea(roleKey ?? step).path)
      }
      onTry={
        step === "parent" && guests
          ? () => {
              setForChild(true);
              go("name");
            }
          : undefined
      }
    />
  );
}

/** One of the three doors: a person drawn in clay, who they are and what they come for. */
function Door({
  pic,
  tone,
  name,
  onClick,
}: {
  pic: ClayName;
  tone: string;
  name: "student" | "teacher" | "parent";
  onClick: () => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      className="nb-door nb-tr-press"
      style={
        {
          "--fill": tokenVar(`color.pill.${tone}.fill`),
          "--line": tokenVar(`color.pill.${tone}.line`),
        } as React.CSSProperties
      }
      onClick={onClick}
    >
      <Clay name={pic} width={112} />
      <b>{t(`entry.door.${name}`)}</b>
      <span>{t(`entry.door.${name}Text`)}</span>
    </button>
  );
}

const PIN_MIN = 4;
const PIN_MAX = 6;
const JOIN = ["code", "username", "pin"] as const;

/** A class student: the class code from their card, their username, then the PIN on big keys (or the keyboard). */
function Join({
  back,
  onClose,
  enter,
}: {
  back: () => void;
  onClose: () => void;
  enter: () => void;
}) {
  const t = useT();
  const [at, setAt] = useState(0);
  const [form, setForm] = useState({ joinCode: "", username: "", pin: "" });
  const [state, setState] = useState<{
    busy?: boolean;
    error?: "wrong" | "locked" | "failed";
  }>({});
  const [joined, setJoined] = useState<{
    name?: string;
    className?: string;
  } | null>(null);
  const send = async () => {
    setState({ busy: true });
    const r = await fetch("/api/v1/auth/student", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    }).catch(() => null);
    if (!r?.ok) {
      setForm((f) => ({ ...f, pin: "" }));
      return setState({
        error:
          r?.status === 429 ? "locked" : r?.status === 401 ? "wrong" : "failed",
      });
    }
    const who = (await r.json().catch(() => ({}))) as {
      name?: string;
      className?: string;
    };
    // Their own record from the class becomes the reader on this device, so their pages and stars are here at once.
    await bringToDevice(readDevice()).catch(() => false);
    setJoined(who);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (at < 2) setAt(at + 1);
    else if (form.pin.length >= PIN_MIN) void send();
  };
  if (joined)
    return (
      <Dialog
        title={t("entry.welcome", { name: joined.name ?? "" })}
        art={
          <>
            <Shower />
            <Clay name="who-student" width={120} />
          </>
        }
        onClose={enter}
        actions={
          <Button kind="yellow" icon="play" onClick={enter}>
            {t(joined.className ? "entry.openClass" : "entry.openBook")}
          </Button>
        }
      >
        <p className="nb-m0" role="status">
          {joined.className
            ? t("entry.joined", { name: joined.className })
            : t("entry.joinedOwn")}
        </p>
        <p className="nb-muted nb-small nb-m0">{t("entry.staysIn")}</p>
      </Dialog>
    );
  const typed = (n: number) =>
    setForm((f) =>
      f.pin.length < PIN_MAX ? { ...f, pin: `${f.pin}${n}` } : f,
    );
  return (
    <Dialog
      title={t("entry.join")}
      back={at > 0 ? () => setAt(at - 1) : back}
      onClose={onClose}
    >
      <ol className="nb-plain nb-join-steps" aria-label={t("entry.steps")}>
        {JOIN.map((k, i) => (
          <li
            key={k}
            aria-current={i === at ? "step" : undefined}
            data-done={i < at ? "" : undefined}
          >
            <span aria-hidden="true">
              {i < at ? <Icon name="check" size={16} /> : t.num(i + 1)}
            </span>
            {t(`student.${k}`)}
          </li>
        ))}
      </ol>
      {/* One form, so a password manager and the Enter key see a sign-in; each step asks for one thing. */}
      <form className="nb-stack nb-join" onSubmit={submit}>
        {at === 0 && (
          <label key="code" className="nb-field">
            <span className="nb-join-ask">{t("entry.askCode")}</span>
            <input
              className="nb-input nb-input-code nb-join-big"
              dir="ltr"
              lang="en"
              name="classCode"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              autoFocus
              required
              minLength={4}
              maxLength={12}
              value={form.joinCode}
              onChange={(e) => setForm({ ...form, joinCode: e.target.value })}
            />
            <span className="nb-muted nb-small">{t("entry.codeHint")}</span>
          </label>
        )}
        {at === 1 && (
          <label key="username" className="nb-field">
            <span className="nb-join-ask">{t("entry.askUsername")}</span>
            <input
              className="nb-input nb-join-big"
              dir="auto"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              required
              maxLength={40}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
            <span className="nb-muted nb-small">{t("entry.usernameHint")}</span>
          </label>
        )}
        {at === 2 && (
          <>
            <label key="pin" className="nb-field">
              <span className="nb-join-ask">{t("entry.askPin")}</span>
              <PinInput
                secret
                name="pin"
                autoComplete="current-password"
                autoFocus
                required
                minLength={PIN_MIN}
                maxLength={PIN_MAX}
                value={form.pin}
                onChange={(pin) => setForm({ ...form, pin })}
              />
            </label>
            {state.error && (
              <p className="nb-error nb-m0" role="alert">
                {t(
                  state.error === "failed"
                    ? "entry.noAnswer"
                    : `student.${state.error}`,
                )}
              </p>
            )}
            <div
              className="nb-keypad"
              role="group"
              aria-label={t("entry.keypad")}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="nb-key nb-tr-press"
                  onClick={() => typed(n)}
                >
                  {t.num(n)}
                </button>
              ))}
              <button
                type="button"
                className="nb-key nb-tr-press"
                aria-label={t("entry.erase")}
                onClick={() =>
                  setForm((f) => ({ ...f, pin: f.pin.slice(0, -1) }))
                }
              >
                <Icon name="eraser" size={26} />
              </button>
              <button
                type="button"
                className="nb-key nb-tr-press"
                onClick={() => typed(0)}
              >
                {t.num(0)}
              </button>
              <button
                type="submit"
                className="nb-key nb-key-go nb-tr-press"
                aria-label={t("account.signInAction")}
                disabled={state.busy || form.pin.length < PIN_MIN}
              >
                <Icon
                  name="check"
                  size={28}
                  colours={{ fill: "color.surface", line: "color.surface" }}
                />
              </button>
            </div>
            <span className="nb-muted nb-small">
              {t(state.busy ? "account.busy" : "entry.forgotPin")}
            </span>
          </>
        )}
        {at < 2 && (
          <button type="submit" className="nb-btn nb-btn-primary">
            {t("entry.next")}
          </button>
        )}
      </form>
    </Dialog>
  );
}

/** The reader's name, and an avatar if they like; without one, the first letter of the name. */
function NameStep({
  forChild,
  back,
  onClose,
  onDone,
}: {
  forChild: boolean;
  back: () => void;
  onClose: () => void;
  onDone: (name: string, avatar: LocalProfile["avatar"]) => void;
}) {
  const { catalog } = useApp();
  const t = useT();
  const [name, setName] = useState("");
  const [face, setFace] = useState<string | null>(null);
  const faces = catalog.avatars
    .filter((a) => a.kind === "asset" && a.value)
    .map((a) => a.value as string);
  const letter = initialOf(name);
  const avatar: LocalProfile["avatar"] = face
    ? { kind: "asset", value: face }
    : { kind: "letter", value: letter };
  const done = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) onDone(name.trim(), avatar);
  };
  return (
    <Dialog
      title={t(forChild ? "entry.nameChild" : "entry.nameTitle")}
      art={
        <span className="nb-entry-face" aria-hidden="true">
          <Avatar
            big
            profile={
              face || letter
                ? {
                    avatar,
                    colorTokenKey:
                      catalog.avatarColors[0] ?? "color.purple.deep",
                  }
                : null
            }
          />
        </span>
      }
      back={back}
      onClose={onClose}
    >
      <form className="nb-stack nb-join" onSubmit={done}>
        <label className="nb-field">
          <span className="nb-label">
            {t(forChild ? "entry.childName" : "entry.yourName")}
          </span>
          <input
            className="nb-input"
            dir="auto"
            name="reader"
            autoComplete="off"
            autoFocus
            required
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {faces.length > 0 && (
          <div className="nb-field">
            <span className="nb-label">{t("entry.pickFace")}</span>
            <PersonAvatars
              keys={faces}
              value={face}
              label={t("entry.pickFace")}
              onPick={(k) => setFace(k === face ? null : k)}
            />
          </div>
        )}
        <button type="submit" className="nb-btn nb-btn-primary">
          {t("entry.next")}
        </button>
      </form>
    </Dialog>
  );
}

/** A teacher's or a parent's sign-in, or a learner's own by email. */
function SignInStep({
  door,
  methods,
  people,
  next,
  notice,
  back,
  onClose,
  onSignedIn,
  onTry,
}: {
  door: "teacher" | "parent" | "email";
  methods: Methods;
  people: SamplePerson[];
  next?: string;
  notice: React.ReactNode;
  back: () => void;
  onClose: () => void;
  onSignedIn: (roleKey?: string) => void;
  /** Goes on without an account, where that is offered. */
  onTry?: () => void;
}) {
  const t = useT();
  // These doors are for a new account; whoever has one can still sign in from here.
  const [mode, setMode] = useState<SignInMode>("signUp");
  return (
    <Dialog
      title={t(`entry.${door}.${mode}`)}
      art={
        <Clay
          name={
            door === "teacher"
              ? "who-teacher"
              : door === "parent"
                ? "who-parents"
                : "who-student"
          }
          width={104}
        />
      }
      back={back}
      onClose={onClose}
    >
      {notice}
      <SignInForm
        methods={methods}
        mode={mode}
        onMode={setMode}
        as={door === "email" ? "student" : door}
        next={
          next ?? t.href(door === "email" ? "/cards" : staffArea(door).path)
        }
        onSignedIn={() => onSignedIn()}
      />
      {!methods.email && !methods.local && (
        <p className="nb-muted nb-m0">{t("signIn.soon")}</p>
      )}
      <LocalPeople methods={methods} people={people} onSignedIn={onSignedIn} />
      {onTry && (
        <button type="button" className="nb-entry-link" onClick={onTry}>
          {t("entry.tryChild")}
        </button>
      )}
    </Dialog>
  );
}

type LoginDoor = "student" | "teacher" | "parent";
const LOGIN_DOORS: LoginDoor[] = ["student", "teacher", "parent"];

/** Signing in with an account already made: a student with their card or their account, a teacher or a parent with theirs. */
function LoginStep({
  first,
  methods,
  people,
  next,
  notice,
  onClose,
  onCard,
  onNew,
  onSignedIn,
}: {
  first: LoginDoor;
  methods: Methods;
  people: SamplePerson[];
  next?: string;
  notice: React.ReactNode;
  onClose: () => void;
  onCard: () => void;
  onNew: () => void;
  onSignedIn: (door: LoginDoor, roleKey?: string) => void;
}) {
  const t = useT();
  const [door, setDoor] = useState<LoginDoor>(first);
  const student = door === "student";
  return (
    <Dialog title={t("entry.login")} onClose={onClose}>
      {notice}
      <Seg
        wide
        label={t("entry.kind")}
        value={door}
        onChange={setDoor}
        options={LOGIN_DOORS.map((d) => ({
          value: d,
          label: t(`entry.door.${d}`),
        }))}
      />
      {student && methods.student && (
        <button type="button" className="nb-way nb-tr-press" onClick={onCard}>
          <Clay name="who-student" width={56} />
          <span className="nb-way-text">
            <b>{t("entry.withCard")}</b>
            <span>{t("entry.withCardText")}</span>
          </span>
          <Icon name="forward" size={22} colours={ARROW} />
        </button>
      )}
      <SignInForm
        key={door}
        methods={methods}
        mode="signIn"
        as={door}
        next={next ?? t.href(student ? "/cards" : staffArea(door).path)}
        onSignedIn={() => onSignedIn(door)}
      />
      {!student && (
        <LocalPeople
          methods={methods}
          people={people.filter(
            (p) => (door === "parent") === (p.roleKey === "parent"),
          )}
          onSignedIn={(roleKey) => onSignedIn(door, roleKey)}
        />
      )}
      <p className="nb-m0 nb-center">
        {t("entry.noneYet")}{" "}
        <button type="button" className="nb-entry-link" onClick={onNew}>
          {t("entry.newAccount")}
        </button>
      </p>
    </Dialog>
  );
}

/** The sample accounts of the local database, to sign in as without a password. */
function LocalPeople({
  methods,
  people,
  onSignedIn,
}: {
  methods: Methods;
  people: SamplePerson[];
  onSignedIn: (roleKey: string) => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const as = async (p: SamplePerson) => {
    setBusy(true);
    const r = await fetch("/api/v1/auth/local", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId: p.id }),
    });
    setBusy(false);
    if (r.ok) onSignedIn(p.roleKey);
  };
  if (!methods.local || !people.length) return null;
  return (
    <>
      <p className="nb-muted nb-m0">{t("signIn.local")}</p>
      <div className="nb-people">
        {people.map((p) => (
          <button
            key={p.id}
            type="button"
            className="nb-person nb-tr-press"
            disabled={busy}
            aria-label={t("signIn.as", { name: p.name })}
            onClick={() => as(p)}
          >
            <span className="nb-big-avatar nb-staff-avatar" aria-hidden="true">
              <span className="nb-avatar-letter">{initialOf(p.name)}</span>
            </span>
            <b dir="auto">{p.name}</b>
            <span className="nb-muted">{t(staffArea(p.roleKey).label)}</span>
          </button>
        ))}
      </div>
    </>
  );
}

/** What the placement test is, before it opens on a screen of its own. */
function LevelStep({ skip, onClose }: { skip: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <Dialog
      title={t("placement.title")}
      art={<Clay name="rocket" width={88} />}
      onClose={onClose}
      actions={
        <Button kind="yellow" icon="play" href={t.href("/placement")}>
          {t("placement.start")}
        </Button>
      }
    >
      <p className="nb-m0">{t("entry.levelText")}</p>
      <ol className="nb-plain nb-level-steps">
        {(["book", "check", "flag"] as const).map((icon, i) => (
          <li key={icon}>
            <span className="nb-level-n" aria-hidden="true">
              {t.num(i + 1)}
            </span>
            <Icon name={icon} size={26} />
            <span className="nb-way-text">
              <b>{t(`entry.level${i + 1}`)}</b>
              <span>{t(`entry.level${i + 1}Text`)}</span>
            </span>
          </li>
        ))}
      </ol>
      <ul className="nb-plain nb-level-tags">
        <li>{t("entry.levelCards", { n: t.num(30) })}</li>
        <li>{t("entry.levelTime", { n: t.num(5) })}</li>
        <li>{t("entry.levelCalm")}</li>
      </ul>
      {skip && (
        <Link href={t.href("/cards")} className="nb-entry-link">
          {t("entry.levelSkip")}
        </Link>
      )}
    </Dialog>
  );
}
