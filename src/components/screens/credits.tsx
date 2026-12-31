"use client";

import { useApp, useT } from "@/components/app/app-data";
import { CONTACT_ICON, type Contact } from "@/components/app/contacts";
import { tokenVar } from "@/components/book/word";
import { initialOf } from "@/lib/initial";
import { Icon } from "@/components/book/icon";
import { PageHead } from "@/components/book/parts";

import credits from "../../../seed/credits.json";

/** The colours behind the first letters, in turn; white reads on each of them. */
const COLOURS = ["color.danger", "color.blue", "color.teal.deep", "color.purple.deep"];

/**
 * The team and review board (seed/credits.json). Each text is Arabic with its English beside it; a language with
 * neither shows the Arabic.
 */
type Words = { role: string; name: string; letter?: string; about: string; affiliation?: string; dua?: string };
type Person = Words & { en: Words; contacts?: Contact[] };

function Contacts({ of, name }: { of: Contact[]; name: string }) {
  const t = useT();
  return (
    <ul className="nb-plain nb-credit-contacts">
      {of.map((c) => (
        <li key={c.href}>
          <a
            href={c.href}
            className="nb-credit-link nb-tr-press"
            title={c.label}
            aria-label={`${t(`credits.contact.${c.kind}`)}: ${name}, ${c.label}`}
            target={c.href.startsWith("http") ? "_blank" : undefined}
            rel="noreferrer"
          >
            <Icon name={CONTACT_ICON[c.kind]} size={22} />
            <span>{t(`credits.contact.${c.kind}`)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Credits() {
  const { locale } = useApp();
  const t = useT();
  const english = locale.code === "en";
  const say = <T extends object>(x: T & { en: T }): T => (english ? x.en : x);
  const words = { dir: english ? "ltr" : "rtl", lang: english ? "en" : "ar" };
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
      <p className="nb-band nb-m0 nb-credits-free">
        <Icon name="heart" size={26} /> <b>{t("site.free")}</b>
      </p>
      {credits.groups.map((g) => (
        <section key={g.key} id={`nb-credits-${g.key}`} className="nb-card nb-anim-rise nb-jump-to">
          <h2 className="nb-h2">{t(`credits.group.${g.key}`)}</h2>
          <p className="nb-muted nb-credits-intro" {...words}>
            {say<{ intro: string }>(g).intro}
          </p>
          <ul className="nb-plain nb-credits-grid" data-group={g.key} {...words}>
            {(g.people as Person[]).map((person, i) => {
              const p = say<Words>(person);
              const team = g.key === "team";
              return (
                <li key={p.name} className="nb-credit">
                  <div className="nb-credit-head">
                    <span
                      className="nb-credit-letter"
                      aria-hidden="true"
                      style={team ? { background: tokenVar(COLOURS[i % COLOURS.length]) } : undefined}
                    >
                      {p.letter ?? initialOf(p.name)}
                    </span>
                    <span className="nb-credit-who">
                      <h3 className="nb-credit-name">{p.name}</h3>
                      <span className="nb-credit-role">{p.role}</span>
                    </span>
                  </div>
                  {person.contacts && <Contacts of={person.contacts} name={p.name} />}
                  <details className="nb-credit-more">
                    <summary lang={locale.code} dir={locale.dir}>
                      {t("credits.more")}
                    </summary>
                    {p.affiliation && <p className="nb-credit-about">{p.affiliation}</p>}
                    <p className="nb-credit-about">{p.about}</p>
                  </details>
                </li>
              );
            })}
          </ul>
          {(g.people as Person[]).map((person) => {
            // Under the cards, signed, so the cards stay of one height.
            const { dua, name } = say<Words>(person);
            return dua ? (
              <p key={name} className="nb-dua nb-credits-dua" {...words}>
                {dua}{" "}
                <span className="nb-dua-by">
                  — {name}
                </span>
              </p>
            ) : null;
          })}
        </section>
      ))}
      <section id="nb-credits-method" className="nb-card nb-anim-rise nb-jump-to">
        <h2 className="nb-h2">{t("credits.group.method")}</h2>
        <ul className="nb-plain nb-credit-method" {...words}>
          {credits.method.map((m) => {
            const { lead, text } = say<{ lead: string; text: string }>(m);
            return (
              <li key={lead}>
                <Icon name="check" size={20} tone="lime" /> <b>{lead}</b> {text}
              </li>
            );
          })}
        </ul>
      </section>
      <p className="nb-muted nb-center nb-small" {...words}>
        {say<{ footer: string }>(credits).footer}
      </p>
    </main>
  );
}
