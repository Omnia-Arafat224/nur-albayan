import { z } from "zod";

import { guard, privateJson, problem } from "@/lib/api";
import { unlinkChild } from "@/modules/classroom/children";

/** Takes a linked child off this account; their record stays with their class. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/v1/me/children/[studentId]">) {
  const g = await guard("reports.view");
  if (g.error) return g.error;
  const { studentId } = await ctx.params;
  if (!z.uuid().safeParse(studentId).success) return problem(404, "No such child");
  await unlinkChild(g.db, g.viewer.profileId, studentId);
  return privateJson({ ok: true });
}
