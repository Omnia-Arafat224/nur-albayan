import { z } from "zod";

import { body, guard, privateJson, problem } from "@/lib/api";
import { unlinkChild } from "@/modules/classroom/children";
import { releaseStudent, renameStudent } from "@/modules/classroom/service";

const patch = z.object({ name: z.string().trim().min(1).max(40) });

/** Renames a teacher's student or a parent's own child; every device of the account takes the name at its next sync. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/v1/me/readers/[studentId]">) {
  const g = await guard("reports.view");
  if (g.error) return g.error;
  const { studentId } = await ctx.params;
  if (!z.uuid().safeParse(studentId).success) return problem(404, "No such reader");
  const b = await body(req, patch);
  if (b.error) return b.error;
  const done = await renameStudent(g.db, g.viewer.profileId, studentId, b.data.name);
  return done ? privateJson({ ok: true }) : problem(404, "No such reader");
}

/**
 * Takes a reader out of this account for good: a teacher's student leaves their list and their classes, and a class
 * child leaves a parent's account (the class keeps them). Every device of the account drops them at its next sync.
 */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/v1/me/readers/[studentId]">) {
  const g = await guard("reports.view");
  if (g.error) return g.error;
  const { studentId } = await ctx.params;
  if (!z.uuid().safeParse(studentId).success) return problem(404, "No such reader");
  const gone =
    (await releaseStudent(g.db, g.viewer.profileId, studentId)) ||
    (await unlinkChild(g.db, g.viewer.profileId, studentId));
  if (!gone) return problem(404, "No such reader");
  return privateJson({ ok: true });
}
