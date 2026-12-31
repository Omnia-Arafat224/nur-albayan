import { z } from "zod";

import { body, guard, privateJson, problem } from "@/lib/api";
import { addReadersToClass, classClosed, isOwnGroup, ownsClassroom } from "@/modules/classroom/service";

const pick = z.object({ studentIds: z.array(z.string().uuid()).min(1).max(200) });

/** Adds readers kept on the teacher's own devices to this class. Only adds: their reading stays where it is. */
export async function POST(req: Request, ctx: RouteContext<"/api/v1/classrooms/[id]/readers">) {
  const g = await guard("classrooms.manage");
  if (g.error) return g.error;
  const { id } = await ctx.params;
  if (isOwnGroup(g.viewer, id) || !(await ownsClassroom(g.db, g.viewer, id))) return problem(404, "No such classroom");
  if (await classClosed(g.db, g.viewer, id)) return problem(403, "Classes are turned off");
  const b = await body(req, pick);
  if (b.error) return b.error;
  return privateJson({ added: await addReadersToClass(g.db, g.viewer.profileId, id, b.data.studentIds) });
}
