import { LearnIndex } from "@/components/screens/learn";
import { learnIndex, learnQuestions, learnUnits } from "@/modules/site/learn";
import { openMeta } from "@/modules/site/seo";

export async function generateMetadata(props: PageProps<"/[locale]/learn">) {
  const { locale } = await props.params;
  const { title, text } = learnIndex(locale);
  return openMeta({ locale, path: "/learn", title, description: text });
}

export default async function Page(props: PageProps<"/[locale]/learn">) {
  const { locale } = await props.params;
  const { title, intro } = learnIndex(locale);
  return <LearnIndex title={title} intro={intro} units={learnUnits(locale)} questions={learnQuestions(locale)} />;
}
