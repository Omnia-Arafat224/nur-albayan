"use client";

import { useApp, useT } from "@/components/app/app-data";
import { tokenVar } from "@/components/book/word";
import { initialOf } from "@/lib/initial";
import { Icon } from "@/components/book/icon";
import { Tag, PageHead } from "@/components/book/parts";

import credits from "../../../seed/credits.json";

/** The colours behind the first letters, in turn; white reads on each of them. */
const COLOURS = ["color.danger", "color.blue", "color.teal.deep", "color.purple.deep"];

/**
 * The team and review board (seed/credits.json, from the original site's credits page). The people and
 * their descriptions are Arabic in every language; only the headings are translated.
 */
type Contact = { kind: string; label: string; href: string };
type Person = { role: string; name: string; letter?: string; about: string; affiliation?: string; dua?: string; contacts?: Contact[] };

export function Credits() {
  const { locale } = useApp();
  const t = useT();
  return (
    <main className="nb-page nb-credits">
      <PageHead title={t("credits.title")} intro={t("credits.intro")}>
        <nav className="nb-jumps" aria-label={t("credits.jumps")}>
          {[...credits.groups.map((g) => g.key), "method"].map((k) => (
            <a key={k} href={`#nb-credits-${k}`} className="nb-btn nb-btn-soft nb-w-auto">
              {t(`credits.jump.${k}`)}
            </a>
          ))}
        </nav>
      </PageHead>
      {credits.groups.map((g) => (
        <section key={g.key} id={`nb-credits-${g.key}`} className="nb-card nb-anim-rise nb-jump-to">
          <h2 className="nb-h2">{t(`credits.group.${g.key}`)}</h2>
          <p className="nb-muted" dir="rtl" lang="ar">
            {g.intro}
          </p>
          <ul className="nb-plain nb-credits-grid">
            {(g.people as Person[]).map((p, i) => (
              <li key={p.name} className="nb-credit" dir="rtl" lang="ar">
                <div className="nb-credit-head">
                  <span
                    className="nb-credit-letter"
                    aria-hidden="true"
                    style={{ background: tokenVar(COLOURS[i % COLOURS.length]) }}
                  >
                    {p.letter ?? initialOf(p.name)}
                  </span>
                  <span className="nb-credit-who">
                    <Tag palette={g.key === "team" ? "lime" : "sky"}>{p.role}</Tag>
                    <h3 className="nb-credit-name">{p.name}</h3>
                  </span>
                </div>
                {p.affiliation && <p className="nb-muted nb-small nb-m0">{p.affiliation}</p>}
                <details className="nb-credit-more">
                  <summary lang={locale.code} dir={locale.dir}>
                    {t("credits.more")}
                  </summary>
                  <p className="nb-muted nb-m0">{p.about}</p>
                </details>
                {p.dua && <p className="nb-dua">{p.dua}</p>}
                {p.contacts && (
                  <ul className="nb-plain nb-credit-contacts">
                    {p.contacts.map((c) => (
                      <li key={c.href}>
                        <bdi className="nb-muted">{t(`credits.contact.${c.kind}`)}</bdi>{" "}
                        <a
                          href={c.href}
                          dir="ltr"
                          target={c.href.startsWith("http") ? "_blank" : undefined}
                          rel="noreferrer"
                        >
                          {c.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section id="nb-credits-method" className="nb-card nb-anim-rise nb-jump-to">
        <h2 className="nb-h2">{t("credits.group.method")}</h2>
        <ul className="nb-plain nb-credit-method" dir="rtl" lang="ar">
          {credits.method.map((m) => (
            <li key={m.lead}>
              <Icon name="check" size={20} tone="lime" /> <b>{m.lead}</b> {m.text}
            </li>
          ))}
        </ul>
      </section>
      <p className="nb-muted nb-center nb-small" dir="rtl" lang="ar">
        {credits.footer}
      </p>
    </main>
  );
}
