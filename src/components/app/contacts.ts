/** The icon of each way to reach someone (seed/credits.json); a number opens WhatsApp, an address opens a new mail. */
export const CONTACT_ICON: Record<string, string> = {
  whatsapp: "whatsapp",
  email: "mail",
  telegram: "telegram",
  github: "github",
  linkedin: "linkedin",
};

export type Contact = { kind: string; label: string; href: string };
