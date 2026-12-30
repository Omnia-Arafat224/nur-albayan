import { NeedsReader } from "@/components/staff/reader-chip";
import { Words } from "@/components/screens/words";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("words.title");

const partOf = (p: unknown) =>
  p === "learned" || p === "practice" ? p : "due";

export default async function Page({
  searchParams,
}: PageProps<"/[locale]/words">) {
  return (
    <NeedsReader>
      <Words part={partOf((await searchParams).part)} />
    </NeedsReader>
  );
}
