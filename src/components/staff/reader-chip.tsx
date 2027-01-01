"use client";

import Link from "@/components/app/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

import { lastStaff, useMe } from "@/components/app/account";
import { staffArea } from "@/components/app/staff-area";
import { announce } from "@/components/app/announce";
import { useT } from "@/components/app/app-data";
import { Avatar } from "@/components/app/header";
import { readWithStudent } from "@/components/app/sync";
import { DeleteStudentDialog } from "@/components/staff/delete-student";
import { EditStudentDialog } from "@/components/staff/edit-student";
import { Combobox, type ComboOption } from "@/components/book/controls";
import { Icon } from "@/components/book/icon";
import { PageHead } from "@/components/book/parts";
import {
  forgetClassStudents,
  useClassStudents,
} from "@/components/screens/class-reading";
import { active, NO_READER } from "@/modules/progress/local";
import { readDevice, useDevice, writeDevice } from "@/modules/progress/store";

/** True for a signed-in teacher or admin: the reader on their device is a student they read with, not themselves. */
export function useStaffViewer(): boolean {
  const { me } = useMe();
  // While the account is being asked, the teacher last seen on this visit is still the one signed in.
  return me ? me.viewer?.staff === true : lastStaff() !== null;
}

/** True for a signed-in parent: a grown-up who reads with their own children, and has no students or classes. */
export function useParentViewer(): boolean {
  const { me } = useMe();
  return (me ? me.viewer?.roleKey : lastStaff()?.roleKey) === "parent";
}

/** True for a signed-in teacher, the one who has classes to give a live lesson or a race to. */
export function useTeacherViewer(): boolean {
  const { me } = useMe();
  return (me ? me.viewer?.roleKey : lastStaff()?.roleKey) === "teacher";
}

/**
 * The picked student's name when a teacher is reading with one, else null: a student's own screens then speak of
 * that student ("Adam's words") rather than to the reader ("My words").
 */
export function useStaffReaderName(): string | null {
  const staff = useStaffViewer();
  const me = active(useDevice());
  return staff && me ? me.name : null;
}

/**
 * The one place a teacher picks the student they read with, in the header and in the lesson bar: the students of
 * each class (those read with before are on the device; the others come from their class on picking), the
 * teacher's own readers, and ending the reading. A teacher without classes adds a new student here by typing their
 * name. Nothing else on the site switches the reader for a teacher.
 */
export function ReaderChip({ inBar = false }: { inBar?: boolean }) {
  const t = useT();
  const device = useDevice();
  const me = active(device);
  const viewer = useMe().me?.viewer;
  const classStudents = useClassStudents();
  const parent = useParentViewer();
  const router = useRouter();
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(
    null,
  );
  const mineId = me?.room?.studentId ?? me?.link?.studentId;

  const groups = new Map<string, { title: string; options: ComboOption[] }>();
  const add = (key: string, title: string, option: ComboOption) => {
    const g = groups.get(key) ?? { title, options: [] };
    g.options.push(option);
    groups.set(key, g);
  };
  const here = new Set<string>();
  for (const p of device.profiles) {
    // One student once, even if this device holds them both from a class and from the teacher's own list.
    const sid = p.room?.studentId ?? p.link?.studentId;
    if (sid && here.has(sid)) continue;
    if (sid) here.add(sid);
    // Without classes (the teacher's choice, or the site's), a class student is listed with the teacher's own.
    if (p.room && !viewer?.ownGroup)
      add(p.room.classroomId, p.room.className, { value: p.id, label: p.name });
    else
      add(
        "own",
        t(
          parent
            ? "reader.mineChild"
            : viewer?.ownGroup
              ? "reader.mine"
              : "reader.others",
        ),
        { value: p.id, label: p.name },
      );
  }
  for (const c of classStudents)
    if (!here.has(c.studentId))
      add(c.classroomId, c.className, {
        value: `class:${c.classroomId}:${c.studentId}`,
        label: c.name,
      });
  const lists = [...groups.values()].map((g) => ({
    ...g,
    options: g.options.sort((a, b) => a.label.localeCompare(b.label, "ar")),
  }));
  // Without classes, a name not on the list is added as a new student of the teacher's, and read with at once.
  const own = viewer?.ownGroup ?? null;
  const actions: ComboOption[] = [
    // The picked student's own page and the placement test, whenever the teacher wants them.
    ...(me
      ? [
          {
            value: "profile",
            label: t("nav.profileOf", { name: me.name }),
            icon: <Icon name="profile" size={22} />,
          },
          {
            value: "placement",
            label: t("placement.forName", { name: me.name }),
            icon: <Icon name="flag" size={22} />,
          },
        ]
      : []),
    ...(me
      ? [
          {
            value: "end",
            label: t("reader.end"),
            hint: t("reader.endHint"),
            icon: <Icon name="stop" size={22} />,
          },
        ]
      : []),
    // Editing or deleting the picked student, without going through their pages. A parent does it on the child's page.
    ...(me && mineId && !parent
      ? [
          {
            value: "edit",
            label: t("teacher.editStudent", { name: me.name }),
            icon: <Icon name="pen" size={22} />,
          },
          {
            value: "delete",
            label: t("teacher.deleteStudent", { name: me.name }),
            icon: <Icon name="trash" size={22} />,
          },
        ]
      : []),
    ...(parent
      ? [
          {
            value: "child",
            label: t("parent.add"),
            icon: <Icon name="profile" size={22} />,
          },
        ]
      : []),
    // With no student yet and classes on, students are added there. Without classes, the empty list says to type a name.
    ...(lists.length || own || parent
      ? []
      : [
          {
            value: "classes",
            label: t("reader.noStudents"),
            icon: <Icon name="grid-3" size={22} />,
          },
        ]),
  ];
  const typedAction = own
    ? (name: string): ComboOption => ({
        value: `add:${name.slice(0, 40)}`,
        label: t("reader.add", { name: name.slice(0, 40) }),
        icon: <Icon name="profile" size={22} />,
      })
    : undefined;
  const adding = useRef(false);
  const addStudent = async (name: string) => {
    if (!own || adding.current) return;
    adding.current = true;
    const r = await fetch(`/api/v1/classrooms/${own}/students`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: name }),
    }).catch(() => null);
    const made = r?.ok ? ((await r.json()) as { id: string }) : null;
    const ok =
      made &&
      (await readWithStudent(
        { classroomId: own, studentId: made.id, className: "" },
        true,
      ));
    forgetClassStudents();
    adding.current = false;
    // Added but not opened here: the student is in the list now, so the teacher picks them rather than adding again.
    if (!made) return announce(t("reader.addFailed"));
    if (!ok) return announce(t("reader.addedPick", { name }));
    announce(t("teacher.added", { name }));
  };

  const pick = (value: string) => {
    if (value.startsWith("add:")) return void addStudent(value.slice(4));
    if (value === "delete")
      return me && mineId
        ? setDeleting({ id: mineId, name: me.name })
        : undefined;
    if (value === "edit")
      return me && mineId
        ? setRenaming({ id: mineId, name: me.name })
        : undefined;
    if (value === "end")
      return writeDevice({ ...readDevice(), activeId: NO_READER });
    if (value === "profile" || value === "placement")
      return router.push(t.href(`/${value}`));
    if (value === "child") return router.push(t.href("/parent?add"));
    if (value === "classes") return router.push(t.href("/teacher/classes"));
    const [kind, classroomId, studentId] = value.split(":");
    if (kind !== "class")
      return writeDevice({ ...readDevice(), activeId: value });
    const c = classStudents.find(
      (x) => x.classroomId === classroomId && x.studentId === studentId,
    );
    if (!c) return;
    void readWithStudent(c).then((ok) => {
      if (!ok) announce(t("grade.openFailed"));
    });
  };

  return (
    <>
      <Combobox
        label={t(parent ? "reader.menuChild" : "reader.menu")}
        placeholder={t(parent ? "reader.pickChild" : "reader.pick")}
        value={me?.id ?? null}
        groups={lists}
        actions={actions}
        typedAction={typedAction}
        emptyText={t(
          !lists.length && own ? "reader.typeToAdd" : "reader.noMatch",
        )}
        leading={<Avatar profile={me} />}
        className={`nb-reader-chip${inBar ? " nb-reader-chip-bar" : ""}${me ? "" : " nb-reader-chip-none"}`}
        onChange={pick}
      />
      {renaming && (
        <EditStudentDialog
          student={renaming}
          onClose={() => setRenaming(null)}
          onDone={() => router.refresh()}
        />
      )}
      {deleting && (
        <DeleteStudentDialog
          student={deleting}
          onClose={() => setDeleting(null)}
          onDone={() => router.refresh()}
        />
      )}
    </>
  );
}

/**
 * A student's own screens (their words, badges and profile) on a teacher's device with no student picked: a prompt
 * to pick one instead of an empty learner's record. Anyone else sees the screen.
 */
export function NeedsReader({
  children,
  inside = false,
}: {
  children: ReactNode;
  inside?: boolean;
}) {
  const t = useT();
  const staff = useStaffViewer();
  const me = active(useDevice());
  const area = staffArea(
    useMe().me?.viewer?.roleKey ?? lastStaff()?.roleKey ?? "teacher",
  );
  const child = useParentViewer() ? "Child" : "";
  if (!staff || me) return children;
  // Inside the parent's area the page already has its main part.
  const Box = inside ? "div" : "main";
  return (
    <Box className={inside ? undefined : "nb-page"}>
      <PageHead
        title={t(`reader.needTitle${child}`)}
        intro={t(`reader.needIntro${child}`)}
      >
        <div className="nb-row nb-center-y">
          <ReaderChip />
          <Link
            href={t.href(area.path)}
            className="nb-btn nb-btn-soft nb-w-auto"
          >
            <Icon name="tools" size={22} /> {t(area.label)}
          </Link>
        </div>
      </PageHead>
    </Box>
  );
}
