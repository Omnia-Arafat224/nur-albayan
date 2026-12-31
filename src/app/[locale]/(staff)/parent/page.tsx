import { ParentHome } from "@/components/parent/parent-home";
import { getDb } from "@/db/client";
import { studentSignInReady } from "@/modules/auth/student-session";
import { classesAllowed } from "@/modules/classroom/service";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("parent.title");

export default async function Page({ searchParams }: PageProps<"/[locale]/parent">) {
  const { add } = await searchParams;
  return (
    <ParentHome
      key={add === undefined ? "home" : "add"}
      startAdding={add !== undefined}
      canLink={studentSignInReady() && (await classesAllowed(await getDb()))}
    />
  );
}
