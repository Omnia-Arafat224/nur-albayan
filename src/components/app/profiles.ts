"use client";

import { active, type DeviceState, type LocalProfile, newProfile } from "@/modules/progress/local";
import { writeDevice } from "@/modules/progress/store";

import { lastStaff } from "./account";
import type { AppData } from "./app-data";

type Catalog = AppData["catalog"];

/** A fresh device profile with the first letter avatar and the first colour, made active. */
export function addProfile(
  state: DeviceState,
  catalog: Catalog,
  name: string,
  avatar?: LocalProfile["avatar"],
  colour?: string,
) {
  const letter = catalog.avatars.find((a) => a.kind === "letter");
  const me = newProfile(
    crypto.randomUUID(),
    name,
    avatar ?? { kind: "letter", value: letter?.value ?? "" },
    colour ?? catalog.avatarColors[0] ?? "color.blue",
  );
  writeDevice({ ...state, profiles: [...state.profiles, me], activeId: me.id });
  return me;
}

/**
 * The active profile, or a new one when this device has none yet. A teacher or a parent who reads or plays with
 * nobody picked gets one that is not kept: saving to it changes nothing, so no nameless student joins their list.
 */
export function ensureProfile(state: DeviceState, catalog: Catalog, name: string) {
  const me = active(state);
  if (me) return me;
  if (lastStaff()) return newProfile(crypto.randomUUID(), name, { kind: "letter", value: "" }, "color.blue");
  return addProfile(state, catalog, name);
}
