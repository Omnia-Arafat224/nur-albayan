"use client";

import { useEffect } from "react";

import { useApp, useNumbering, useT } from "@/components/app/app-data";
import { Clay } from "@/components/book/clay";
import { Icon } from "@/components/book/icon";
import { PrintButton } from "@/components/book/parts";

/**
 * The winning team's certificate, over the podium on the teacher's screen: the site's certificate sheet with the
 * team's name, its members and the page, to print (or save as PDF) and hang in the class. Only the sheet prints.
 */
export function TeamCertificate({
  team,
  members,
  page,
  teacher,
  onClose,
}: {
  team: string;
  members: string[];
  page: number;
  teacher: string;
  onClose: () => void;
}) {
  const t = useT();
  const { locale } = useApp();
  const nu = useNumbering();
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { dateStyle: "long" });
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="nb-live-cert" role="dialog" aria-modal="true" aria-label={t("live.race.cert")}>
      <div className="nb-cert-bar nb-no-print">
        <button type="button" className="nb-btn nb-btn-quiet nb-w-auto" onClick={onClose}>
          <Icon name="back" size={20} tone="lavender" /> {t("live.race.certBack")}
        </button>
        <PrintButton icon="certificate" label={t("live.race.print")} />
      </div>
      <div className="nb-cert-frame">
        <article className="nb-cert" data-look="corners" aria-label={t("live.race.cert")}>
          <div className="nb-cert-in">
            {[1, 2, 3, 4].map((n) => (
              <Clay key={n} name="corner" width={104} className="nb-cert-corner" />
            ))}
            <p className="nb-cert-brand">{t("brand.name")}</p>
            <h1 className="nb-cert-h">{t("live.race.cert")}</h1>
            <p className="nb-cert-line">{t("cert.givenTo")}</p>
            <p className="nb-cert-name">{team}</p>
            <p className="nb-cert-line">{t("live.race.certFor", { page: t.num(page) })}</p>
            <ul className="nb-live-cert-members">
              {members.map((m) => (
                <li key={m} dir="auto">
                  {m}
                </li>
              ))}
            </ul>
            <p className="nb-cert-dua">{t("cert.dua")}</p>
            <div className="nb-cert-foot">
              <div>
                <span className="nb-cert-sign" dir="auto">
                  {teacher}
                </span>
                <span className="nb-muted">{t("cert.teacher")}</span>
              </div>
              <span className="nb-cert-seal" aria-hidden="true">
                <Clay name="star" width={84} className="nb-cert-star" />
              </span>
              <div>
                <span className="nb-cert-sign">{date.format(new Date())}</span>
                <span className="nb-muted">{t("cert.date")}</span>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
