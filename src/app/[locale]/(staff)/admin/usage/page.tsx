import { requireStaff } from "@/components/staff/access";
import { AdminUsage } from "@/components/staff/admin-usage";
import { titled } from "@/modules/i18n/title";
import { usageSummary } from "@/modules/teachers/service";

export const generateMetadata = titled("usage.title");

const RANGES = [7, 30, 90];

export default async function Page({ params, searchParams }: PageProps<"/[locale]/admin/usage">) {
  const { db } = await requireStaff((await params).locale, "settings.platform");
  const asked = Number((await searchParams).days);
  return <AdminUsage data={await usageSummary(db, RANGES.includes(asked) ? asked : 30)} ranges={RANGES} />;
}
