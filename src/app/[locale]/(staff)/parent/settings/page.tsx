import { LearnerSettings } from "@/components/screens/settings";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("parent.navSettings");

/** The picked child's settings, inside the parent's area. */
export default function Page() {
  return <LearnerSettings inside />;
}
