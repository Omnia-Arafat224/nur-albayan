"use client";

import { PageHead, ScrollBox } from "@/components/book/parts";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { Stepper, Switch } from "@/components/book/controls";
import { Button, Note, Panel } from "@/components/book/ui";
import { Icon } from "@/components/book/icon";
import { paletteOf } from "@/components/screens/word-game";
import type { BadgeAdmin } from "@/modules/admin/service";

import { ContentTabs } from "./admin-content";

/** Level 0, then one for each unit of the book. */
const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

type LocaleView = { code: string; name: string; dir: "ltr" | "rtl"; isDefault: boolean };

/** Sends one change and reports how it went in the shared words. */
function useSave() {
  const t = useT();
  const router = useRouter();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const send = async (url: string, data: unknown, bad = "rewards.failed") => {
    setNote(null);
    const r = await fetch(url, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    }).catch(() => null);
    setNote(
      r?.ok ? { ok: true, text: t("texts.saved") } : { ok: false, text: t(r?.status === 400 ? bad : "rewards.failed") },
    );
    if (r?.ok) router.refresh();
    return Boolean(r?.ok);
  };
  const shown = note && (
    <span className={note.ok ? "nb-muted" : "nb-error"} role={note.ok ? "status" : "alert"}>
      {note.text}
    </span>
  );
  return { send, shown };
}

/** Badges a learner can earn, all editable data, each folded to its name and rule. Levels follow the book's units (modules/progress/skill). */
export function AdminRewards({ data, locales }: { data: { badges: BadgeAdmin[] }; locales: LocaleView[] }) {
  const t = useT();
  return (
    <div className="nb-stack-lg">
      <PageHead bare title={t("admin.content")} intro={t("rewards.intro")} />
      <ContentTabs />
      <Panel title={t("rewards.levels")} intro={t("rewards.levelsIntro")} icon="ladder" headId="nb-levels">
        <ol className="nb-plain nb-level-chips">
          {LEVELS.map((n) => (
            <li key={n}>
              <b>{t.num(n)}</b> {t(`level.skill.${n}`)}
            </li>
          ))}
        </ol>
        <Button icon="text" href={t.href("/admin/texts")} className="nb-self-start">
          {t("rewards.editNames")}
        </Button>
      </Panel>
      <section className="nb-stack" aria-labelledby="nb-badges">
        <div className="nb-row nb-center-y">
          <h2 className="nb-h2 nb-m0" id="nb-badges">
            {t("rewards.badges")}
          </h2>
          <span className="nb-muted">
            {t("rewards.count", {
              n: t.num(data.badges.length),
              on: t.num(data.badges.filter((b) => b.enabled).length),
            })}
          </span>
        </div>
        <ScrollBox label={t("rewards.badges")}>
        <ul className="nb-plain nb-rewards nb-grid nb-grid-320">
          {data.badges.map((b) => (
            <BadgeRow key={b.key} badge={b} locales={locales} />
          ))}
        </ul>
        </ScrollBox>
      </section>
      <Note>{t("rewards.note")}</Note>
    </div>
  );
}

function Names({
  locales,
  values,
  onChange,
  description,
}: {
  locales: LocaleView[];
  values: Record<string, { name: string; description?: string }>;
  onChange: (code: string, v: { name: string; description?: string }) => void;
  description?: boolean;
}) {
  const t = useT();
  return (
    <div className="nb-text-langs">
      {locales.map((l) => (
        <div key={l.code} className="nb-stack">
          <label className="nb-field">
            <span className="nb-label">{t("rewards.name", { lang: l.name })}</span>
            <input
              className="nb-input"
              dir={l.dir}
              lang={l.code}
              maxLength={60}
              value={values[l.code]?.name ?? ""}
              onChange={(e) => onChange(l.code, { ...values[l.code], name: e.target.value })}
            />
          </label>
          {description && (
            <label className="nb-field">
              <span className="nb-label">{t("rewards.description", { lang: l.name })}</span>
              <input
                className="nb-input"
                dir={l.dir}
                lang={l.code}
                maxLength={200}
                value={values[l.code]?.description ?? ""}
                onChange={(e) => onChange(l.code, { name: values[l.code]?.name ?? "", description: e.target.value })}
              />
            </label>
          )}
        </div>
      ))}
    </div>
  );
}

function BadgeRow({ badge, locales }: { badge: BadgeAdmin; locales: LocaleView[] }) {
  const t = useT();
  const { locale } = useApp();
  const { send, shown } = useSave();
  const start = Object.fromEntries(
    locales.map((l) => [
      l.code,
      { name: badge.i18n[l.code]?.name ?? "", description: badge.i18n[l.code]?.description ?? "" },
    ]),
  );
  const [names, setNames] = useState(start);
  const [count, setCount] = useState(badge.criteria.count ?? 1);
  const pal = paletteOf(badge.fillTokenKey);
  const dirty =
    count !== (badge.criteria.count ?? 1) ||
    locales.some(
      (l) => names[l.code].name !== start[l.code].name || names[l.code].description !== start[l.code].description,
    );
  const save = async () => {
    if (count !== (badge.criteria.count ?? 1) && !(await send(`/api/v1/admin/badges/${badge.key}`, { count }))) return;
    for (const l of locales) {
      const v = names[l.code];
      if (
        (v.name !== start[l.code].name || v.description !== start[l.code].description) &&
        v.name.trim() &&
        v.description.trim()
      )
        if (
          !(await send(`/api/v1/admin/badges/${badge.key}`, {
            locale: l.code,
            name: v.name.trim(),
            description: v.description.trim(),
          }))
        )
          return;
    }
  };
  return (
    <li className="nb-card nb-reward-badge">
      <div className="nb-spread">
        <span className="nb-row nb-center-y">
          <Icon name={badge.iconKey} size={34} tone={pal} />
          <b>
            {(badge.i18n[locale.code] ?? badge.i18n[locales.find((l) => l.isDefault)?.code ?? ""])?.name ?? badge.key}
          </b>
        </span>
        <Switch
          label={t("rewards.enabled")}
          checked={badge.enabled}
          onChange={(v) => void send(`/api/v1/admin/badges/${badge.key}`, { enabled: v })}
        />
      </div>
      <details className="nb-details" name="nb-badge-edit">
        <summary>
          {t("rewards.edit")}
          {badge.criteria.count !== undefined && (
            <span className="nb-muted">
              {t(`rewards.rule.${badge.criteria.type}`)}: {t.num(badge.criteria.count)}
            </span>
          )}
        </summary>
        <div className="nb-stack">
      <Names
        description
        locales={locales}
        values={names}
        onChange={(c, v) => setNames({ ...names, [c]: { name: v.name, description: v.description ?? "" } })}
      />
      {badge.criteria.count !== undefined && (
        <Stepper
          label={t(`rewards.rule.${badge.criteria.type}`)}
          value={count}
          min={1}
          max={10_000}
          format={t.num}
          onChange={setCount}
          lessLabel={t("stepper.less")}
          moreLabel={t("stepper.more")}
        />
      )}
        </div>
      </details>
      {(dirty || shown) && (
        <div className="nb-row nb-center-y">
          {dirty && (
            <button type="button" className="nb-btn nb-btn-ok nb-w-auto" onClick={save}>
              {t("admin.save")}
            </button>
          )}
          {shown}
        </div>
      )}
    </li>
  );
}
