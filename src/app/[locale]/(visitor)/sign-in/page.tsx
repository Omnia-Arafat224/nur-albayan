import { VisitorPage } from "@/components/screens/visitor-page";
import { safePath } from "@/modules/auth/redirect";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("signIn.title");

/**
 * Signing in has no page of its own: this address is the front page with its window open, at the door asked for
 * (`as`): a class student's, a teacher's, a parent's, or keeping a reader's progress. Sections closed to visitors, a role that may
 * not open a page and an unfinished sign-in all come here; the window says why only when something went wrong.
 */
export default async function Page({ searchParams }: PageProps<"/[locale]/sign-in">) {
  const { denied, failed, as, next: asked } = await searchParams;
  const next = safePath(typeof asked === "string" ? asked : undefined);
  return (
    <VisitorPage
      stay
      open={as === "student" ? "join" : as === "save" ? "save" : as === "parent" ? "loginParent" : as === "teacher" || denied ? "loginTeacher" : as === "new" ? "who" : "login"}
      next={next}
      notice={denied ? "denied" : failed ? "failed" : undefined}
    />
  );
}
