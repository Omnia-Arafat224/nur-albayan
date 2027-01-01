import { redirect } from "next/navigation";

import { VisitorPage } from "@/components/screens/visitor-page";
import { getDb } from "@/db/client";
import { guestsOpen } from "@/modules/auth/guest-gate";
import { getViewer } from "@/modules/auth/viewer";
import { pageText } from "@/modules/i18n/title";
import { NO_READER } from "@/modules/progress/local";
import { DEVICE_KEY } from "@/modules/progress/keys";
import { openMeta, siteFacts } from "@/modules/site/seo";

export async function generateMetadata(props: PageProps<"/[locale]">) {
  const { locale } = await props.params;
  const [title, description] = [await pageText(locale, "seo.home.title"), await pageText(locale, "seo.home.text")];
  return openMeta({ locale, path: "", title, description, whole: true });
}

/**
 * The site's front page. Opening the site, whoever is signed in goes straight to the book's pages, and so does a reader
 * kept on this device (only the browser knows them, so it is asked before the page is painted). The logo's link
 * (?home=1) stays here for everyone.
 */
export default async function Page(props: PageProps<"/[locale]">) {
  const { locale } = await props.params;
  const viewer = await getViewer(await getDb());
  const known = viewer && {
    name: viewer.displayName,
    roleKey: viewer.roleKey,
    avatar: viewer.avatar ?? null,
    staff: viewer.permissions.includes("reports.view"),
  };
  // With the lessons closed to visitors, a reader kept on this device signs in from here too.
  const stay = (await props.searchParams).home !== undefined || (!known && !(await guestsOpen("lessons")));
  if (known && !stay) redirect(`/${locale}/cards`);
  const cards = JSON.stringify(`/${locale}/cards`);
  const boot = `try{var d=JSON.parse(localStorage.getItem(${JSON.stringify(DEVICE_KEY)})||"{}");if((d.profiles||[]).length&&d.activeId!==${JSON.stringify(NO_READER)})location.replace(${cards})}catch(e){}`;
  return (
    <>
      {!stay && <script dangerouslySetInnerHTML={{ __html: boot }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: await siteFacts(locale) }} />
      <VisitorPage stay={stay} known={known} />
    </>
  );
}
