"use client";

import { useApp, useT } from "@/components/app/app-data";
import { ensureProfile } from "@/components/app/profiles";
import { active, type LocalProfile } from "@/modules/progress/local";
import { updateProfile, useDevice } from "@/modules/progress/store";

/**
 * Changes the reader's own choices (the settings page, the quick settings, the profile form). Every change is
 * stamped, so the newer of this device and the account wins. A visitor with no reader yet gets one on their first
 * change (as cards and games do), so no step comes first.
 */
export function useReaderEdit() {
  const t = useT();
  const { catalog } = useApp();
  const device = useDevice();
  const me = active(device);
  const edit = (fn: (p: LocalProfile) => LocalProfile) =>
    updateProfile((me ?? ensureProfile(device, catalog, t("profile.defaultName"))).id, (p) => ({
      ...fn(p),
      prefsAt: new Date().toISOString(),
    }));
  const set = (key: string, value: unknown) =>
    edit((p) => ({ ...p, settings: { ...p.settings, [key]: value } }));
  return { me, edit, set };
}
