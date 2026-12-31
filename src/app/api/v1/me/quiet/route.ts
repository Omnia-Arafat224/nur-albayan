import { guard, privateJson } from "@/lib/api";
import { quietStudents } from "@/modules/classroom/quiet";

/** This teacher's own students who have not read for a week, class by class, for the notifications. */
export async function GET() {
  const g = await guard("classrooms.manage");
  if (g.error) return g.error;
  return privateJson(await quietStudents(g.db, g.viewer.profileId));
}
