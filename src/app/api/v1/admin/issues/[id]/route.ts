import { z } from "zod";

import { body, guard, privateJson, problem } from "@/lib/api";
import { replyToIssue, setIssueStatus } from "@/modules/issues/service";
import { ISSUE_STATUSES, REPLY_MAX } from "@/modules/issues/shared";

/** Moves a report along (new, being worked on, done), with an answer to the teacher who sent it if one is given. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/v1/admin/issues/[id]">) {
  const g = await guard("issues.manage");
  if (g.error) return g.error;
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return problem(404, "No such report");
  const b = await body(
    req,
    z.object({ status: z.enum(ISSUE_STATUSES), reply: z.string().trim().min(1).max(REPLY_MAX).optional() }),
  );
  if (b.error) return b.error;
  if (b.data.reply && !(await replyToIssue(g.db, id, g.viewer.profileId, b.data.reply)))
    return problem(409, "The sender cannot be answered here");
  return (await setIssueStatus(g.db, id, b.data.status)) ? privateJson({ ok: true }) : problem(404, "No such report");
}
