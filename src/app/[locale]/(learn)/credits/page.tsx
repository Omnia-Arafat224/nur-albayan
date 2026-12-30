import { Credits } from "@/components/screens/credits";
import { opened } from "@/modules/site/seo";

export const generateMetadata = opened("/credits", "credits.title", "credits.intro");

export default function Page() {
  return <Credits />;
}
