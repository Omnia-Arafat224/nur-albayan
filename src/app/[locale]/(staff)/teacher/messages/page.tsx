import { TeacherAlerts } from "@/components/staff/alerts";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("alerts.title");

/** Every notification of the bell: recordings waiting to be heard, students who paused, and the administrator's messages. */
export default function Page() {
  return <TeacherAlerts />;
}
