import { CardsHome } from "@/components/screens/cards-home";
import { rulePages } from "@/modules/content/rules";
import { opened } from "@/modules/site/seo";

export const generateMetadata = opened("/cards", "seo.cards.title", "seo.cards.text");

/** The cards view: every page with words to read, opened card by card. */
export default function Page() {
  return <CardsHome rulePages={rulePages()} />;
}
