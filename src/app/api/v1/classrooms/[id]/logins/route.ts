import { z } from "zod";

import { body, guard, privateJson, problem } from "@/lib/api";
import { issueLogins } from "@/modules/classroom/logins";
import { classClosed, isOwnGroup, ownsClassroom } from "@/modules/classroom/service";

const ask = z.object({ students: z.array(z.uuid()).min(1).max(200), fresh: z.boolean() });

/** The login cards of the picked students: gives a sign-in name to whoever has none and, with `fresh`, new PINs. */
export async function POST(req: Request, ctx: RouteContext<"/api/v1/classrooms/[id]/logins">) {
  const g = await guard("classrooms.manage");
  if (g.error) return g.error;
  const { id } = await ctx.params;
  // Signing in takes a class code, so only a class has cards.
  if (isOwnGroup(g.viewer, id) || !(await ownsClassroom(g.db, g.viewer, id)))
    return problem(404, "No such classroom");
  if (await classClosed(g.db, g.viewer, id)) return problem(403, "Classes are turned off");
  const b = await body(req, ask);
  if (b.error) return b.error;
  return privateJson(await issueLogins(g.db, id, b.data.students, b.data.fresh));
}
