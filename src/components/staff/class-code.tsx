"use client";

import { useState } from "react";

import { useT } from "@/components/app/app-data";
import { copyText } from "@/components/app/clipboard";

/** A class's join code with a button that copies it; the button says so for a moment, to a screen reader too. */
export function ClassCode({ code, boxes = false }: { code: string; boxes?: boolean }) {
  const t = useT();
  const [said, setSaid] = useState("");
  return (
    <span className="nb-code">
      <span className="nb-code-label">{t("classes.code")}</span>
      <code className={boxes ? "nb-code-boxes" : undefined} dir="ltr" aria-label={[...code].join(" ")}>
        {boxes ? [...code].map((c, i) => <span key={i}>{c}</span>) : code}
      </code>
      <button
        type="button"
        className="nb-code-copy nb-tr-press"
        aria-label={t("classes.copyCodeAria", { code })}
        onClick={async () => {
          setSaid(t((await copyText(code)) ? "classes.codeCopied" : "classes.copyFailed"));
          setTimeout(() => setSaid(""), 2500);
        }}
      >
        {said || t("classes.copyCode")}
      </button>
      <span role="status" className="nb-sr-only">
        {said}
      </span>
    </span>
  );
}
