"use client";

import Link from "@/components/app/link";
import { useT } from "@/components/app/app-data";
import { homeworkLeft } from "@/components/app/my-class";
import { Icon } from "@/components/book/icon";
import { ScrollBox, Tag } from "@/components/book/parts";
import { Panel } from "@/components/book/ui";
import { Pill } from "@/components/book/word";
import { HomeworkItems } from "@/components/screens/class-home";
import type { LinkedChild } from "@/modules/classroom/children";
import { type LocalProfile, openMistakes, scriptOfMistake } from "@/modules/progress/local";

/** The words this child was told "try again" on: the hardest first, `most` of them, and the way to practise. */
export function PracticeBox({ child, most }: { child: LocalProfile; most: number }) {
  const t = useT();
  const words = openMistakes(child).sort((a, b) => b.missCount - a.missCount);
  return (
    <Panel
      title={t("parent.box")}
      intro={t(words.length ? "parent.boxText" : "parent.boxNone")}
      headId="nb-parent-box"
      side={words.length > 0 && <Tag palette="salmon">{t.num(words.length)}</Tag>}
    >
      {words.length > 0 && (
        <>
          <ul className="nb-plain nb-parent-words">
            {words.slice(0, most).map((w) => (
              <li key={w.itemId}>
                <Pill segments={w.segments} script={scriptOfMistake(w)} palette="pink" size={26} />
              </li>
            ))}
            {words.length > most && <li className="nb-muted">{t("parent.more", { n: t.num(words.length - most) })}</li>}
          </ul>
          <Link href={t.href("/words?part=practice")} className="nb-btn nb-btn-soft nb-w-auto nb-self-start">
            <Icon name="box" size={22} /> {t("parent.practise")}
          </Link>
        </>
      )}
    </Panel>
  );
}

/** What a child's teacher sends home: the class, what is left of the homework and the notes. `full` lists them all. */
export function FromTeacher({
  linked,
  full,
  onLink,
}: {
  linked: LinkedChild | null | undefined;
  full?: boolean;
  /** Opens the window that links a child to their class, where classes are on. */
  onLink?: () => void;
}) {
  const t = useT();
  const room = linked?.class;
  const left = homeworkLeft(room);
  const notes = (linked?.notes ?? []).slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Panel
      title={t("parent.fromTeacher")}
      headId="nb-parent-teacher"
      intro={
        room
          ? `${t("parent.inClass", { name: room.name })} · ${t("parent.teacherOf", { name: room.teacher })}`
          : linked === undefined
            ? undefined
            : t("parent.noClass")
      }
    >
      {!room && linked !== undefined && onLink && (
        <button type="button" className="nb-btn nb-btn-soft nb-w-auto nb-self-start" onClick={onLink}>
          <Icon name="grid-3" size={22} /> {t("parent.link")}
        </button>
      )}
      {room && (
        <>
          <p className="nb-m0">
            {left > 0 ? (
              <Tag palette="yellow">{t("parent.homeworkLeft", { n: t.num(left) })}</Tag>
            ) : (
              t("parent.homeworkNone")
            )}
          </p>
          {full && <HomeworkItems room={room} />}
          {full && <h3 className="nb-h3 nb-m0">{t("parent.notes")}</h3>}
          {notes.length === 0 ? (
            full && <p className="nb-muted nb-m0">{t("parent.notesNone")}</p>
          ) : (
            <ScrollBox label={t("parent.notes")}>
              <ul className="nb-plain nb-parent-notes">
                {(full ? notes : notes.slice(0, 1)).map((n) => (
                  <li key={n.bookPage}>
                    <b>{t("notes.page", { page: t.num(n.bookPage) })}</b>
                    {n.rating !== null && (
                      <span className="nb-row nb-nowrap" role="img" aria-label={t("notes.stars", { n: t.num(n.rating) })}>
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Icon key={i} name="star" size={18} tone={i <= n.rating! ? undefined : "gray"} />
                        ))}
                      </span>
                    )}
                    {n.body && <p dir="auto">{n.body}</p>}
                  </li>
                ))}
              </ul>
            </ScrollBox>
          )}
        </>
      )}
    </Panel>
  );
}
