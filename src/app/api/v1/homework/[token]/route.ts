import { body, guard, privateJson, problem } from "@/lib/api";
import { deleteHomework, updateHomework } from "@/modules/homework/service";
import { homeworkPatch } from "@/modules/homework/shared";

/** Changes the teacher's own homework: whose it is, its last day, or what is played. Its link stays the same. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/v1/homework/[token]">) {
  const g = await guard("classrooms.manage");
  if (g.error) return g.error;
  const b = await body(req, homeworkPatch);
  if (b.error) return b.error;
  const h = await updateHomework(g.db, g.viewer.profileId, (await ctx.params).token, b.data);
  return h ? privateJson(h) : problem(404, "Unknown homework");
}

/** Deletes the teacher's own homework with its recordings; its link opens nothing after that. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/v1/homework/[token]">) {
  const g = await guard("classrooms.manage");
  if (g.error) return g.error;
  const done = await deleteHomework(g.db, g.viewer.profileId, (await ctx.params).token);
  if (done === "files") return problem(502, "The recordings could not be deleted");
  return done ? privateJson({ ok: true }) : problem(404, "Unknown homework");
}
