import "server-only";

import { inArray } from "drizzle-orm";

import { getDb } from "@/db/client";
import * as s from "@/db/schema";
import { supabaseConfigured } from "@/lib/supabase/server";
import { guestsOpen } from "@/modules/auth/guest-gate";
import { socialProviders } from "@/modules/auth/redirect";
import { studentSignInReady } from "@/modules/auth/student-session";
import { localSignIn } from "@/modules/auth/viewer";
import { classesAllowed } from "@/modules/classroom/service";
import { anyOf, GREETERS, VERSES } from "@/modules/site/verses";

import { Landing } from "./landing";

/** The front page as the server prepares it: the ways to sign in, and this visit's verse and animal. */
export async function VisitorPage(props: Pick<React.ComponentProps<typeof Landing>, "open" | "next" | "notice" | "stay" | "known">) {
  const local = localSignIn();
  const db = await getDb();
  const people = local
    ? await db
        .select({ id: s.profiles.id, name: s.profiles.displayName, roleKey: s.profiles.roleKey })
        .from(s.profiles)
        .where(inArray(s.profiles.roleKey, ["admin", "teacher", "parent"]))
    : [];
  return (
    <Landing
      {...props}
      people={people}
      guests={await guestsOpen("lessons")}
      methods={{
        email: supabaseConfigured(),
        local,
        social: supabaseConfigured() ? socialProviders() : [],
        student: studentSignInReady() && (await classesAllowed(db)),
      }}
      verse={anyOf(VERSES)}
      greeter={GREETERS[anyOf(GREETERS)]}
    />
  );
}
