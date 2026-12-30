import { ParentChild } from "@/components/parent/parent-child";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("parent.follow");

export default function Page() {
  return <ParentChild />;
}
