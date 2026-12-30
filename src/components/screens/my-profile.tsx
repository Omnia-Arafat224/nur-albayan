"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useMe, useNewcomer } from "@/components/app/account";
import { NeedsReader, useParentViewer, useStaffViewer } from "@/components/staff/reader-chip";
import { active } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";
import { PageHead } from "@/components/book/parts";
import { useT } from "@/components/app/app-data";

import { Profile, ProfileEdit } from "./profile";
import { LearnerSettings } from "./settings";

export type ProfilePart = "reader" | "edit" | "settings";

/**
 * "My profile": the reader's own page, with two pages behind it, each one step back from it: their name and picture
 * (?part=edit), and their settings (?part=settings, which the header's gear opens). A teacher sets a student's
 * settings on the student's page in the dashboard, not here; a parent sets their child's here.
 */
export function MyProfile({ part }: { part: ProfilePart }) {
  const t = useT();
  const staff = useStaffViewer();
  const parent = useParentViewer();
  const me = active(useDevice());
  const { me: account, ready } = useMe();
  const router = useRouter();
  // Nobody yet: no reader on this device and no account. An empty page of noughts says nothing; the front page asks
  // who is here, and comes back.
  const none = useNewcomer() && part !== "settings";
  const nobody = none && ready && !account?.viewer && !account?.student;
  const door = t.href(`/sign-in?next=${encodeURIComponent(t.href("/profile"))}`);
  useEffect(() => {
    if (nobody) router.replace(door);
  }, [nobody, door, router]);
  const back = { href: t.href("/profile"), label: t("nav.profile") };
  if (none) return <main className="nb-page" aria-busy="true" />;
  return (
    <NeedsReader>
      {part === "edit" && me ? (
        <ProfileEdit top={<PageHead bare title={t("profile.edit", { name: me.name })} back={back} />} />
      ) : part === "settings" && (!staff || parent) ? (
        <LearnerSettings back={back} />
      ) : (
        <Profile />
      )}
    </NeedsReader>
  );
}
