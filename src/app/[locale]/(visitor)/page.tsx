import { redirect } from "next/navigation";

import { VisitorPage } from "@/components/screens/visitor-page";
import { getDb } from "@/db/client";
import { getViewer } from "@/modules/auth/viewer";
import { NO_READER } from "@/modules/progress/local";
import { DEVICE_KEY } from "@/modules/progress/keys";

/**
 * The site's front page, for someone who is new here. Whoever is signed in goes straight to the book's pages, and so
 * does a reader kept on this device (only the browser knows them, so it is asked before the page is painted).
 */
export default async function Page(props: PageProps<"/[locale]">) {
  const { locale } = await props.params;
  if (await getViewer(await getDb())) redirect(`/${locale}/cards`);
  const cards = JSON.stringify(`/${locale}/cards`);
  const boot = `try{var d=JSON.parse(localStorage.getItem(${JSON.stringify(DEVICE_KEY)})||"{}");if((d.profiles||[]).length&&d.activeId!==${JSON.stringify(NO_READER)})location.replace(${cards})}catch(e){}`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: boot }} />
      <VisitorPage />
    </>
  );
}
