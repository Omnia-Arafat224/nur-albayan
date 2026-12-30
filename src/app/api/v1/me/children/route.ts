import { z } from "zod";

import { body, guard, privateJson, problem } from "@/lib/api";
import { studentSignInReady } from "@/modules/auth/student-session";
import { linkChild, linkedChildren } from "@/modules/classroom/children";
import { classesAllowed } from "@/modules/classroom/service";

/** The children in a teacher's class linked to this account, with their homework and the teacher's notes. */
export async function GET() {
  const g = await guard("reports.view");
  if (g.error) return g.error;
  return privateJson({ children: await linkedChildren(g.db, g.viewer.profileId) });
}

const card = z.object({
  joinCode: z.string().trim().min(4).max(12),
  username: z.string().trim().min(1).max(40),
  pin: z.string().regex(/^\d{4,6}$/),
});

/** Links a child in a teacher's class, with the card they sign in with. */
export async function POST(req: Request) {
  const g = await guard("reports.view");
  if (g.error) return g.error;
  if (!studentSignInReady()) return problem(503, "Student sign-in is not set up yet");
  if (!(await classesAllowed(g.db))) return problem(403, "Classes are turned off");
  const b = await body(req, card);
  if (b.error) return b.error;
  const r = await linkChild(g.db, g.viewer.profileId, b.data);
  if (!r.ok) return problem(r.reason === "locked" ? 429 : 422, "No such student", { reason: r.reason });
  return privateJson({ studentId: r.studentId }, 201);
}
