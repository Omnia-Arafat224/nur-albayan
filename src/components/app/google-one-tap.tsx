"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { announce } from "@/components/app/announce";
import { useApp, useT } from "@/components/app/app-data";
import { staffArea } from "@/components/app/staff-area";
import { askGoogle, GOOGLE_CLIENT, loadGoogle } from "@/components/app/google-id";
import { opening } from "@/components/app/opening";
import { safePath } from "@/modules/auth/redirect";

/** The sign-in page: after a choice there the visitor goes on (to `next` or the dashboard); anywhere else they stay. */
const SIGN_IN = /^\/sign-in\/?$/;

/**
 * "Continue as …" with Google (One Tap) for a visitor who is not signed in, on every page. Google decides whether its
 * window shows (a Google account open in the browser, not dismissed lately). A choice signs in; on the sign-in page it
 * then opens the dashboard (or the page the visitor was headed to), elsewhere the page just refreshes. An account made
 * this way is a teacher's, like any new account. Renders nothing.
 */
export function GoogleOneTap() {
  const t = useT();
  const { locale } = useApp();
  const path = usePathname();
  const router = useRouter();
  const rest = path.replace(new RegExp(`^/${locale.code}`), "") || "/";
  const here = Boolean(GOOGLE_CLIENT);
  const onSignIn = SIGN_IN.test(rest);
  const [offer, setOffer] = useState(false);

  // Only for a visitor not signed in, on a site where Google sign-in is on.
  useEffect(() => {
    if (!here) return;
    let live = true;
    void opening<{ viewer: unknown; methods?: { social?: string[] } }>("me", "/api/v1/me").then(
      (d) => live && setOffer(Boolean(d && !d.viewer && d.methods?.social?.includes("google"))),
    );
    return () => {
      live = false;
    };
  }, [here, path]);

  useEffect(() => {
    if (!here || !offer) return;
    let gone = false;
    let close: (() => void) | null = null;
    void loadGoogle().then((api) => {
      if (gone || !api) return;
      close = () => api.cancel();
      askGoogle({
        locale: locale.code,
        // The parent's or the student's door, when that is the one open: a new account is then theirs.
        as: onSignIn ? new URLSearchParams(window.location.search).get("as") : null,
        done: (d) => {
          if (!d) return announce(t("account.googleFailed"));
          // On the sign-in page, go where the visitor was headed (a same-site path) or to the dashboard; elsewhere stay put.
          if (onSignIn)
            router.push(
              safePath(new URLSearchParams(window.location.search).get("next")) ??
                t.href(!d.roleKey || d.roleKey === "student" ? "/profile" : staffArea(d.roleKey).path),
            );
          router.refresh();
        },
      });
      api.prompt();
    });
    return () => {
      gone = true;
      close?.();
    };
    // The texts and the router do not change what is offered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here, offer, locale.code, onSignIn]);

  return null;
}
