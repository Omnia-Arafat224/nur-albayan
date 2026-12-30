import { requireStaff } from "@/components/staff/access";
import { AdminOverview } from "@/components/staff/admin-overview";
import { platformOverview } from "@/modules/admin/service";
import { titled } from "@/modules/i18n/title";
import { listIssues } from "@/modules/issues/service";

export const generateMetadata = titled("staff.overview");

const RANGES = [1, 7, 30];

export default async function Page({ params, searchParams }: PageProps<"/[locale]/admin/overview">) {
  const { db } = await requireStaff((await params).locale, "settings.platform");
  const asked = Number((await searchParams).days);
  const [data, issues] = await Promise.all([
    platformOverview(db, RANGES.includes(asked) ? asked : 7),
    listIssues(db, "new"),
  ]);
  return <AdminOverview data={data} ranges={RANGES} issues={issues} />;
}
