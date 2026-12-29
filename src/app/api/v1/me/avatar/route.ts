import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db/client";
import * as s from "@/db/schema";
import { body, privateJson, problem } from "@/lib/api";
import { getViewer } from "@/modules/auth/viewer";
import { isAdultAvatar } from "@/modules/avatars";

const pick = z.object({ avatar: z.string().refine(isAdultAvatar).nullable() });

/**
 * A grown-up's account (a teacher, an admin, later a parent) picks its person avatar, or null to show the initial
 * again. A learner's avatar is part of their reader on the device and travels with its progress instead.
 */
export async function PATCH(req: Request) {
  const db = await getDb();
  const viewer = await getViewer(db);
  if (!viewer?.profileId) return problem(401, "Sign in first");
  const b = await body(req, pick);
  if (b.error) return b.error;
  await db
    .update(s.profiles)
    .set({ avatar: b.data.avatar, updatedAt: new Date() })
    .where(eq(s.profiles.id, viewer.profileId));
  return privateJson({ avatar: b.data.avatar });
}
