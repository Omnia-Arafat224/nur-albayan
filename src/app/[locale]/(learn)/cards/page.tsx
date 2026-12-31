import { CardsHome } from "@/components/screens/cards-home";
import { guestGate } from "@/modules/auth/guest-gate";
import { rulePages } from "@/modules/content/rules";
import { opened } from "@/modules/site/seo";

export const generateMetadata = opened("/cards", "seo.cards.title", "seo.cards.text");

/** The cards view: every page with words to read, opened card by card. */
export default async function Page({ params }: PageProps<"/[locale]/cards">) {
  await guestGate((await params).locale, "lessons");
  return <CardsHome rulePages={rulePages()} />;
}
