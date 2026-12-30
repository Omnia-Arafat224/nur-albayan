"use client";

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
  const back = { href: t.href("/profile"), label: t("nav.profile") };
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
