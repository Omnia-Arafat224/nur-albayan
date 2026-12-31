import { MyProfile } from "@/components/screens/my-profile";
import { guestGate } from "@/modules/auth/guest-gate";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("nav.profile");

export default async function Page({ params, searchParams }: PageProps<"/[locale]/profile">) {
  const { part } = await searchParams;
  await guestGate((await params).locale, "other");
  return <MyProfile part={part === "settings" || part === "edit" ? part : "reader"} />;
}
