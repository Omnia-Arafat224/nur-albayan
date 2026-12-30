import { goTo } from "@/modules/auth/redirect";
import { fromBrowser } from "@/modules/i18n/browser";
import { cachedLocales, cachedPlatformSettings } from "@/modules/site/cached";

/**
 * "/" opens the app in the language the visitor picked (nb-lang), else the one they last used (nb-locale). A first visit gets the default
 * locale, or, when the administrator chose "the visitor's device" (site.localeMode), the first language their
 * browser asks for that the site has.
 */
export async function GET(req: Request) {
  const all = await cachedLocales();
  const cookie = req.headers.get("cookie") ?? "";
  const kept = ["nb-lang", "nb-locale"].map((n) => new RegExp(`(?:^|;\\s*)${n}=([^;]+)`).exec(cookie)?.[1]);
  let code = kept.find((c) => all.some((l) => l.code === c));
  if (!code) {
    const mode = (await cachedPlatformSettings()).find((r) => r.key === "site.localeMode");
    if (mode?.value === "device") code = fromBrowser(req.headers.get("accept-language") ?? "", all);
  }
  code ??= all.find((l) => l.isDefault)?.code ?? all[0]?.code;
  return goTo(`/${code}`);
}
