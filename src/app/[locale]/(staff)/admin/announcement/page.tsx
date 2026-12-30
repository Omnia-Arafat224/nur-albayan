import { requireStaff } from "@/components/staff/access";
import { AdminAnnouncement } from "@/components/staff/admin-content";
import { titled } from "@/modules/i18n/title";
import { settingsAt } from "@/modules/settings/service";

export const generateMetadata = titled("announce.title");

export default async function Page({ params }: PageProps<"/[locale]/admin/announcement">) {
  const { db } = await requireStaff((await params).locale, "settings.platform");
  const settings = await settingsAt(db, "platform", null);
  return <AdminAnnouncement setting={settings.find((s) => s.key === "site.announcement")} />;
}
