import { eq } from "drizzle-orm";

import * as s from "@/db/schema";
import { guard, privateJson } from "@/lib/api";
import { myClass } from "@/modules/classroom/mine";
import { classesAllowed } from "@/modules/classroom/service";

/** The signed-in student's class: its name, its teacher, the page it reached, and the student's own homework. */
export async function GET() {
  const g = await guard("progress.own");
  if (g.error) return g.error;
  const studentId =
    g.viewer.studentId ??
    (await g.db.select({ id: s.students.id }).from(s.students).where(eq(s.students.profileId, g.viewer.profileId)))[0]
      ?.id;
  const on = studentId && (await classesAllowed(g.db));
  return privateJson({ class: on ? await myClass(g.db, studentId) : null });
}
