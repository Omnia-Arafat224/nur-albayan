"use client";

import Link from "@/components/app/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Icon, ON_ACTION } from "@/components/book/icon";
import { tokenVar } from "@/components/book/word";
import { active, totalStars } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";

import { initialOf } from "@/lib/initial";
import { avatarImage } from "@/modules/avatars";
import { AdultAvatarDialog } from "./avatar-picker";

import { ABOUT, lastStaff, rememberStaff, signOut, useMe, useNewcomer } from "./account";
import { useApp, useT } from "./app-data";
import { LangSwitch } from "./lang-switch";
import { VisitHead } from "./visit-head";
import { staffArea } from "./staff-area";
import { useStickyHeader } from "./sticky-header";
import { ReportDialog } from "@/components/app/report-issue";
import { Dropdown } from "@/components/book/controls";
import { homeworkLeft, useMyClass } from "@/components/app/my-class";
import { startTour } from "@/components/app/tour";
import type { TourId } from "@/modules/onboarding/tours";
import { useSkillLevel } from "@/components/app/skill-level";
import { AlertsBell } from "@/components/staff/alerts";
import { ReaderChip } from "@/components/staff/reader-chip";
import { useHideScores } from "@/components/app/sound";
import { Num } from "@/components/book/parts";

/** The book's pages: the one tab of its own in the header. */
const CARDS = { path: "/cards", key: "nav.cards", icon: "grid-3" };
/** A teacher's sections beside the book's pages. */
const STUDENT = [
  { path: "/games", key: "nav.games", icon: "cards" },
  { path: "/words", key: "nav.words", icon: "album" },
  { path: "/badges", key: "nav.badges", icon: "crown" },
];
const TABS = [CARDS, ...STUDENT];
/** A learner's tabs beside the book: the games, and "My achievements" with what opens from it (words, badges). */
const LEARNER = [
  { path: "/games", key: "nav.games", of: ["/games"] },
  { path: "/profile", key: "nav.profile", of: ["/profile", "/words", "/badges"] },
];

/**
 * The site header, the same on every screen for everyone, the teacher's dashboard included: the book's name; one pill
 * of tabs (a learner's: the book, the games, "My achievements", and in a class "My homework" with what is left; a
 * teacher's: the book, games, words, badges); a learner's stars; then the language button, a "Help" menu (the guide, reporting a
 * problem) and, for a reader, the settings and their avatar (with their level) that opens the profile, or signing in with no account; for a
 * teacher, the chip that picks the student they read with, their dashboard and their account (signing out). On narrow
 * screens the tabs drop to a second row. Inside a dashboard the tabs and the chip give way to its name, the
 * notifications and a button that opens the cards. In the dashboard the server says who is signed in (`viewer`), so
 * the header is right at once.
 */
export function Header(props: NonNullable<Parameters<typeof BookHeader>[0]>) {
  const about = ABOUT.test(usePathname());
  const newcomer = useNewcomer();
  const { me, ready } = useMe();
  // Where the lessons need an account, whoever has none gets it on every other page they can reach (a wrong address).
  const { catalog } = useApp();
  const shut = catalog.settings["guests.lessons"] === false;
  const out = shut && ready && !me?.viewer && !me?.student && !lastStaff();
  return ((about && newcomer) || out) && !props.viewer ? <AboutHead /> : <BookHeader {...props} />;
}

/** For a visitor on a page about the site or a wrong address: the front page's own header, with no tabs of a reader they do not have. */
function AboutHead() {
  const t = useT();
  return (
    <VisitHead
      start={
        <>
          <Link href={t.href("#try")} className="nb-visit-link">
            {t("try.link")}
          </Link>
          <Link href={t.href("/guide")} className="nb-visit-link nb-visit-guide">
            {t("entry.guide")}
          </Link>
        </>
      }
    >
      <Link href={t.href("/sign-in")} className="nb-btn nb-btn-primary nb-visit-in">
        {t("signIn.title")}
      </Link>
    </VisitHead>
  );
}

function BookHeader({
  viewer,
  menu,
}: {
  viewer?: { displayName: string; roleKey: string; avatar?: string | null };
  /** The dashboard's "Menu" button, shown in the header where its side menu folds. */
  menu?: React.ReactNode;
} = {}) {
  const { locale } = useApp();
  const t = useT();
  const path = usePathname();
  const rest = path.replace(new RegExp(`^/${locale.code}`), "");
  const current = TABS.filter((x) => rest.startsWith(x.path)).at(-1);
  const strip = useRef<HTMLElement>(null);
  const bar = useStickyHeader<HTMLElement>();
  const device = useDevice();
  const me = active(device);
  const level = useSkillLevel(me).current;
  const stars = me ? totalStars(me) : 0;
  const hideScores = useHideScores();
  const { me: account, ready } = useMe();
  const asked = account?.viewer;
  // While the account is being asked (on every screen change), the teacher last seen is still the one signed in.
  const staff = viewer
    ? {
        name: viewer.displayName,
        roleKey: viewer.roleKey,
        avatar: viewer.avatar ?? null,
      }
    : asked?.staff
      ? {
          name: asked.name,
          roleKey: asked.roleKey,
          avatar: asked.avatar ?? null,
        }
      : account === null
        ? lastStaff()
        : null;
  // A class student's book tab is their class, and "My homework" joins their menu with what is left to do.
  const inClass = !staff && account?.className ? (account.student?.id ?? null) : null;
  const left = homeworkLeft(useMyClass(inClass));
  // With no account, the picture is the way to sign in: to keep the reader on this device, or as someone new.
  const out = ready && !staff && !asked && !account?.student;
  const staffName = staff?.name ?? null;
  const staffRole = staff?.roleKey ?? null;
  const staffAvatar = staff?.avatar ?? null;
  useEffect(() => {
    if (account !== null || viewer)
      rememberStaff(
        staffName && staffRole
          ? { name: staffName, roleKey: staffRole, avatar: staffAvatar }
          : null,
      );
  }, [account, viewer, staffName, staffRole, staffAvatar]);
  // The dashboard is a tab of its own: the admin's area, the teacher's or the parent's.
  const area = staff ? staffArea(staff.roleKey) : null;
  const inDashboard = /^\/(teacher|admin|parent)(\/|$)/.test(rest);
  // In a dashboard the header is the dashboard's own: its name, the notifications and the way back to the cards.
  const board = staff && inDashboard;
  const boardTitle =
    staff?.roleKey === "parent" ? "parent.title" : /^\/admin(\/|$)/.test(rest) ? "nav.adminBoard" : "nav.dashboard";

  useEffect(() => {
    strip.current?.querySelector('[aria-current="page"]')?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [current?.path]);

  return (
    <header className="nb-header nb-hd" role="banner" ref={bar}>
      <Brand tag={area ? t(area.tag) : undefined} />
      {board && <b className="nb-hd-title">{t(boardTitle)}</b>}
      {!board && (
        <nav className="nb-hd-nav nb-hd-pill" aria-label={t("nav.label")} ref={strip}>
          <Link
            href={t.href(CARDS.path)}
            className="nb-hd-tab nb-tr-state nb-tr-press"
            data-tour="cards-tab"
            aria-current={current === CARDS ? "page" : undefined}
          >
            <span>{t(inClass ? "nav.myClass" : CARDS.key)}</span>
          </Link>
          {staff &&
            STUDENT.map((x) => (
              <Link
                key={x.path}
                href={t.href(x.path)}
                className="nb-hd-tab nb-tr-state nb-tr-press"
                aria-current={current === x ? "page" : undefined}
              >
                <span>
                  {t(x.key === "nav.games" ? x.key : `${x.key}Staff`)}
                </span>
              </Link>
            ))}
          {!staff && inClass && (
            <Link href={t.href("/cards#homework")} className="nb-hd-tab nb-tr-state nb-tr-press">
              <span>{t("home.homework")}</span>
              {left > 0 && (
                <span className="nb-hd-count">
                  <b aria-hidden="true">
                    <Num n={left} />
                  </b>
                  <span className="nb-sr-only">{t("home.homeworkNew", { n: t.num(left) })}</span>
                </span>
              )}
            </Link>
          )}
          {!staff &&
            LEARNER.map((x) => (
              <Link
                key={x.path}
                href={t.href(x.path)}
                className="nb-hd-tab nb-tr-state nb-tr-press"
                aria-current={x.of.some((p) => rest.startsWith(p)) ? "page" : undefined}
              >
                <span>{t(x.key)}</span>
              </Link>
            ))}
        </nav>
      )}
      <div className="nb-hd-end">
        {menu}
        {board && rest.startsWith("/teacher") && <AlertsBell />}
        {!staff && !hideScores && (
          <Link href={t.href("/profile")} className="nb-hd-stars nb-tr-press" aria-label={t("nav.starsN", { n: t.num(stars) })}>
            <Icon name="star" size={18} />
            <b aria-hidden="true">
              <Num n={stars} />
            </b>
          </Link>
        )}
        <LangSwitch />
        <HelpMenu tour={inClass && current === CARDS && rest === CARDS.path ? "class" : undefined} />
        {/* A reader's settings are in "My profile"; a teacher's are in their dashboard's menu. */}
        {!staff && (
          <Link
            href={t.href("/profile?part=settings")}
            className="nb-hd-lang nb-hd-help nb-hd-gear nb-tr-press"
            aria-label={t("nav.settings")}
            title={t("nav.settings")}
          >
            <Icon name="settings" size={20} />
          </Link>
        )}
        {/* A teacher's chip picks the student they read with; a reader's avatar opens their profile. */}
        {staff ? (
          <>
            {!board && <ReaderChip />}
            {board && (
              <Link href={t.href("/cards")} className="nb-btn nb-btn-primary nb-hd-open nb-tr-press">
                <Icon name="book" size={20} colours={ON_ACTION} />
                <span>{t(area?.open ?? "nav.openCards")}</span>
              </Link>
            )}
            {area && !board && (
              <Link
                href={t.href(area.path)}
                className="nb-hd-dash nb-tr-press"
                data-tour="dashboard-tab"
                title={t(area.label)}
              >
                <Icon name="grid-3" size={20} />
                <span>{t(area.label)}</span>
              </Link>
            )}
            <AccountMenu name={staff.name} avatar={staff.avatar ?? null} />
          </>
        ) : (
          <Link
            href={t.href(!out ? "/profile" : me ? "/sign-in?as=save" : "/sign-in")}
            className="nb-hd-me nb-tr-press"
            aria-label={
              out ? t("signIn.title") : t("profile.ariaLevel", { name: me?.name ?? t("profile.chip"), level: t(level.key) })
            }
            title={out ? t("signIn.title") : `${me?.name ?? t("profile.chip")} · ${t(level.key)}`}
          >
            <Avatar profile={me} level={level.position} />
          </Link>
        )}
      </div>
    </header>
  );
}

/** A teacher's or admin's account in the header: their avatar (or initial) and name, picking the avatar, and signing out. */
function AccountMenu({
  name,
  avatar,
}: {
  name: string;
  avatar: string | null;
}) {
  const t = useT();
  // The picked avatar shows at once; the account is told in the background.
  const [face, setFace] = useState(avatar);
  const [picking, setPicking] = useState(false);
  // A new avatar from the account (another screen asked again) replaces the one shown.
  const [seen, setSeen] = useState(avatar);
  if (seen !== avatar) {
    setSeen(avatar);
    setFace(avatar);
  }
  // A full load of the book after signing out: every part of the screen then starts as a visitor's.
  const leave = async () => {
    await signOut();
    window.location.assign(t.href("/cards"));
  };
  return (
    <>
      <Dropdown
        label={t("staff.account")}
        className="nb-hd-menu nb-hd-account"
        title={name}
        trigger={
          <>
            <span className="nb-avatar nb-staff-avatar" aria-hidden="true">
              {face ? (
                // eslint-disable-next-line @next/next/no-img-element -- a small local SVG
                <img
                  className="nb-avatar-person"
                  src={avatarImage(face)}
                  alt=""
                />
              ) : (
                <span className="nb-avatar-letter">{initialOf(name)}</span>
              )}
            </span>
            <span className="nb-hd-menu-word">{name}</span>
          </>
        }
        groups={[
          {
            items: [
              {
                key: "face",
                label: t("avatar.mine"),
                icon: <Icon name="profile" size={22} />,
                onSelect: () => setPicking(true),
              },
              {
                key: "out",
                label: t("staff.signOut"),
                icon: <Icon name="sign-out" size={22} />,
                onSelect: () => void leave(),
              },
            ],
          },
        ]}
      />
      {picking && (
        <AdultAvatarDialog
          value={face}
          onPick={setFace}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  );
}

/** The front page, also for someone the site knows: without the mark it would send them on to the book's pages. */
export const HOME = "/?home=1";

/** The book's name and logo, leading to the front page from everywhere. */
export function Brand({
  className,
  tag,
}: {
  className?: string;
  /** Whose view of the site this is, beside the name (a teacher's, an admin's). */
  tag?: string;
}) {
  const t = useT();
  return (
    <Link
      href={t.href(HOME)}
      className={`nb-hd-brand${className ? ` ${className}` : ""}`}
    >
      <span className="nb-hd-logo">
        <Icon name="book" size={26} />
      </span>
      <span className="nb-hd-brand-text">
        <span className="nb-hd-name">{t("brand.name")}</span>
      </span>
      {tag && <span className="nb-hd-tag">{tag}</span>}
    </Link>
  );
}

/** The "Help" menu: the open screen's tour, if it has one to play again (`tour`), the guide, the team and review board (credits) and reporting a problem (the learner's and the staff's header). */
export function HelpMenu({ tour }: { tour?: TourId } = {}) {
  const { locale, catalog } = useApp();
  const t = useT();
  const router = useRouter();
  const path = usePathname();
  const rest = path.replace(new RegExp(`^/${locale.code}`), "");
  const [reporting, setReporting] = useState(false);
  // The projector board fills the screen and has no bar; the administrator may switch reports off.
  const canReport =
    !/\/board(\/|$)/.test(path) && catalog.settings["issues.enabled"] !== false;
  return (
    <>
      <Dropdown
        label={t("nav.helpMenu")}
        className="nb-hd-menu nb-hd-menu-help"
        title={t("nav.help")}
        trigger={
          <>
            <Icon name="question" size={20} />
            <span className="nb-hd-menu-word">{t("nav.help")}</span>
          </>
        }
        groups={[
          {
            items: [
              ...(tour
                ? [
                    {
                      key: "tour",
                      label: t("tour.again"),
                      icon: <Icon name="flag" size={22} />,
                      onSelect: () => startTour(tour),
                    },
                  ]
                : []),
              {
                key: "guide",
                label: t("guide.open"),
                icon: <Icon name="question" size={22} />,
                current: rest.startsWith("/guide"),
                onSelect: () => router.push(t.href("/guide")),
              },
              {
                key: "credits",
                label: t("credits.title"),
                icon: <Icon name="book" size={22} />,
                current: rest.startsWith("/credits"),
                onSelect: () => router.push(t.href("/credits")),
              },
              ...(canReport
                ? [
                    {
                      key: "report",
                      label: t("report.button"),
                      icon: <Icon name="flag" size={22} />,
                      onSelect: () => setReporting(true),
                    },
                  ]
                : []),
            ],
          },
        ]}
      />
      {reporting && <ReportDialog onClose={() => setReporting(false)} />}
    </>
  );
}

/** The learner's letter tile, book icon or person avatar in their colour, with the level badge. */
export function Avatar({
  profile,
  level,
  big,
}: {
  profile: {
    avatar: { kind: string; value: string };
    colorTokenKey: string;
  } | null;
  level?: number;
  big?: boolean;
}) {
  const t = useT();
  const colour = profile ? tokenVar(profile.colorTokenKey) : undefined;
  return (
    <span
      className={big ? "nb-big-avatar" : profile ? "nb-avatar" : "nb-avatar nb-avatar-none"}
      style={colour ? ({ "--c": colour } as React.CSSProperties) : undefined}
      data-filled={profile ? "" : undefined}
    >
      {!profile ? (
        <Icon
          name="profile"
          size={big ? 40 : 24}
          tone={big ? "sky" : undefined}
          colours={big ? undefined : { fill: "color.purple.deep", line: "color.purple.deep" }}
        />
      ) : profile.avatar.kind === "asset" ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small local SVG
        <img
          className="nb-avatar-person"
          src={avatarImage(profile.avatar.value)}
          alt=""
        />
      ) : profile.avatar.kind === "icon" ? (
        <Icon name={profile.avatar.value} size={big ? 40 : 24} />
      ) : (
        <span className="nb-avatar-letter">{profile.avatar.value}</span>
      )}
      {level !== undefined && profile && (
        <span className="nb-avatar-level" aria-hidden="true">
          {t.num(level)}
        </span>
      )}
    </span>
  );
}
