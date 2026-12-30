"use client";

import { useRef, useState } from "react";

import { useT } from "@/components/app/app-data";
import { Icon } from "@/components/book/icon";
import { PageHead } from "@/components/book/parts";

import { ManageStudent } from "./manage-student";
import { byGroup, GROUP_ICON, SettingControl, type SettingView } from "./setting-control";

export type StudentSettingView = SettingView & { fromClass: unknown; own: boolean };

/**
 * One student's own settings, on a page of their own. It says first what differs from the class (each with a button
 * back to the class's value), then lists, group by group (each folds), every setting the teacher may change for
 * this student, and ends with moving them to another class or out of this one. A change is
 * stamped as the student's latest, so their device takes it at its next sync.
 */
export function StudentSettings({
  classroomId,
  student,
  items,
  ownGroup = false,
  others,
}: {
  classroomId: string;
  student: { id: string; name: string };
  items: StudentSettingView[];
  /** A reader in the teacher's own group (no classes): what they fall back to is the teacher's own settings. */
  ownGroup?: boolean;
  /** The teacher's other classes, to move the student to. */
  others: { id: string; name: string }[];
}) {
  const t = useT();
  const { id: studentId, name } = student;
  const own = (key: string) => (ownGroup ? `${key}Own` : key);
  const endpoint = `/api/v1/classrooms/${classroomId}/students/${studentId}/settings`;
  const [list, setList] = useState(items);
  // A control is drawn again (with the class's value) after "back to the class's setting".
  const [drawn, setDrawn] = useState<Record<string, number>>({});
  const [said, setSaid] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const label = (key: string) => t(`setting.${key}`);
  const shown = (s: StudentSettingView, v: unknown) =>
    s.type === "boolean"
      ? t(v === true ? "settings.on" : "settings.off")
      : s.type === "integer"
        ? t.num(Number(v))
        : t(`option.${String(v)}`);
  const change = (key: string, fn: (s: StudentSettingView) => StudentSettingView) =>
    setList((l) => l.map((s) => (s.key === key ? fn(s) : s)));

  const back = async (s: StudentSettingView) => {
    setSaid("");
    const r = await fetch(endpoint, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key: s.key, value: null }),
    }).catch(() => null);
    if (!r?.ok) return setSaid(t("report.failed"));
    change(s.key, (x) => ({ ...x, own: false, value: x.fromClass }));
    setDrawn((d) => ({ ...d, [s.key]: (d[s.key] ?? 0) + 1 }));
    setSaid(t(own("studentSettings.backDone"), { setting: label(s.key), value: shown(s, s.fromClass) }));
    // Its button is gone: the list's heading takes the focus, so the reader stays in the list.
    heading.current?.focus();
  };

  const differ = list.filter((s) => s.own && JSON.stringify(s.value) !== JSON.stringify(s.fromClass));
  return (
    <div className="nb-stack-lg">
      <PageHead
        bare
        back={{
          href: `${t.href(`/teacher/students/${studentId}`)}?class=${classroomId}`,
          label: t("report.open", { name }),
        }}
        title={t("studentSettings.titleOf", { name })}
        intro={t(own("studentSettings.intro"), { name })}
      />
      <section className="nb-card nb-stack" aria-labelledby="nb-student-differ">
        <div className="nb-row nb-center-y">
          <span className="nb-panel-icon" aria-hidden="true">
            <Icon name="star" size={24} />
          </span>
          <h2 className="nb-h2 nb-m0 nb-grow" id="nb-student-differ" ref={heading} tabIndex={-1}>
            {t(own("studentSettings.differTitle"))}
          </h2>
          {differ.length > 0 && <span className="nb-tag">{t.num(differ.length)}</span>}
        </div>
        {differ.length === 0 ? (
          <p className="nb-muted nb-m0">{t(own("studentSettings.same"), { name })}</p>
        ) : (
          <ul className="nb-plain nb-differ">
            {differ.map((s) => (
              <li key={s.key}>
                <span>
                  <b>{label(s.key)}</b>
                  <small>
                    {t(own("studentSettings.versus"), { value: shown(s, s.value), class: shown(s, s.fromClass) })}
                  </small>
                </span>
                <button
                  type="button"
                  className="nb-btn nb-btn-soft nb-w-auto"
                  aria-label={t(own("studentSettings.backFor"), { setting: label(s.key) })}
                  onClick={() => void back(s)}
                >
                  {t(own("studentSettings.back"))}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="nb-muted nb-m0" role="status">
          {said}
        </p>
      </section>
      {byGroup(list).map(({ group, items: here }, i) => (
        <details key={group} className="nb-card nb-unfold" open={i === 0}>
          <summary>
            <span className="nb-panel-icon" aria-hidden="true">
              <Icon name={GROUP_ICON[group] ?? "settings"} size={24} />
            </span>
            <h2 className="nb-h2 nb-m0">{t(`setting.group.${group}`)}</h2>
            <span className="nb-start-chev" aria-hidden="true" />
          </summary>
          <div className="nb-set-list">
            {here.map((s) => (
              <SettingControl
                key={`${s.key}:${drawn[s.key] ?? 0}`}
                setting={s}
                endpoint={endpoint}
                nested
                onSaved={(v) => change(s.key, (x) => ({ ...x, own: true, value: v }))}
              />
            ))}
          </div>
        </details>
      ))}
      {!ownGroup && <ManageStudent classroomId={classroomId} student={student} others={others} />}
    </div>
  );
}
