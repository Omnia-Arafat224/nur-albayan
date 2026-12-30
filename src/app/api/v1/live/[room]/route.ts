import { z } from "zod";

import { body, privateJson, problem } from "@/lib/api";
import { liveRole } from "@/modules/live/access";
import { answerLive, cheerLive, endLive, liveView, openCellLive, openLive, writeLive } from "@/modules/live/service";
import { liveState } from "@/modules/live/shared";

type Ctx = RouteContext<"/api/v1/live/[room]">;
const over = () => problem(404, "No live lesson");

/** What this screen shows now. `?tag=`: the last one it has; the answer is empty (204) while nothing changed. */
export async function GET(req: Request, ctx: Ctx) {
  const { room } = await ctx.params;
  const who = await liveRole(room);
  if (!who.role) return over();
  const view = await liveView(who.db, room, who.studentId);
  if (!view) return over();
  if (new URL(req.url).searchParams.get("tag") === view.tag) return new Response(null, { status: 204 });
  return privateJson(view);
}

/** The teacher opens the class's lesson at a page, or goes back into it; `race`: straight at setting up a race. */
const open = z.object({ open: z.object({ page: z.number().int().min(1).max(200), race: z.boolean().optional() }) });
const answer = z.object({ answer: z.object({ round: z.number().int(), item: z.string().max(64) }) });
const cheer = z.object({ cheer: z.enum(["stars", "claps"]) });
/** A student whose turn it is opens a cell of the game. */
const cell = z.object({ cell: z.object({ item: z.string().min(1).max(64) }) });

export async function POST(req: Request, ctx: Ctx) {
  const { room } = await ctx.params;
  const who = await liveRole(room);
  if (!who.role) return over();
  if (who.role === "teacher") {
    const b = await body(req, open);
    if (b.error) return b.error;
    await openLive(who.db, room, b.data.open.page, b.data.open.race);
    return privateJson({ ok: true });
  }
  const b = await body(req, z.union([answer, cheer, cell]));
  if (b.error) return b.error;
  if ("cheer" in b.data) await cheerLive(who.db, room, who.studentId, b.data.cheer);
  else if ("cell" in b.data) {
    const no = await openCellLive(who.db, room, who.studentId, b.data.cell.item);
    if (no) return problem(no === "over" ? 404 : 409, "Not opened", no);
  } else {
    const no = await answerLive(who.db, room, who.studentId, b.data.answer.round, b.data.answer.item);
    if (no) return problem(no === "over" ? 404 : 409, "Answer not taken", no);
  }
  const view = await liveView(who.db, room, who.studentId);
  return view ? privateJson(view) : over();
}

/** The teacher's change: the whole state, as it should be on every screen. */
export async function PUT(req: Request, ctx: Ctx) {
  const { room } = await ctx.params;
  const who = await liveRole(room);
  if (who.role !== "teacher") return over();
  const b = await body(req, liveState);
  if (b.error) return b.error;
  if (!(await writeLive(who.db, room, b.data))) return over();
  const view = await liveView(who.db, room, null);
  return view ? privateJson(view) : over();
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { room } = await ctx.params;
  const who = await liveRole(room);
  if (who.role !== "teacher") return over();
  await endLive(who.db, room);
  return privateJson({ ok: true });
}
