"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useT } from "@/components/app/app-data";
import { deleteReader, leftClass } from "@/components/app/sync";
import { Select } from "@/components/book/controls";
import { forgetClassStudents } from "@/components/screens/class-reading";

/**
 * At the end of a class student's report: moving them to another of the teacher's classes, and taking them out of
 * this class; for a teacher without classes, deleting the student (either asked once more first). Each goes back to the class's students, where the student is no longer.
 */
export function ManageStudent({
  classroomId,
  student,
  others,
  own = false,
}: {
  classroomId: string;
  student: { id: string; name: string };
  others: { id: string; name: string }[];
  /** A student in no class: they are deleted from the teacher's own list. */
  own?: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = `/api/v1/classrooms/${classroomId}/students/${student.id}`;
  const back = (to: string) => router.push(`${t.href("/teacher")}?class=${to}`);

  const move = async (to: string) => {
    const r = await fetch(url, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ moveTo: to }),
    }).catch(() => null);
    if (!r?.ok) return setError(t("classes.failed"));
    back(to);
  };
  const remove = async () => {
    if (own) {
      if (!(await deleteReader(student.id))) return setError(t("classes.failed"));
      return back(classroomId);
    }
    const r = await fetch(url, { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return setError(t("classes.failed"));
    forgetClassStudents();
    await leftClass(student.id);
    back(classroomId);
  };

  return (
    <section className="nb-card nb-stack nb-no-print" aria-labelledby="nb-manage-student">
      <h2 className="nb-h2 nb-m0" id="nb-manage-student">
        {t(own ? "teacher.deleteStudent" : "teacher.manageStudent", { name: student.name })}
      </h2>
      {others.length > 0 && (
        <Select
          label={t("teacher.moveTo")}
          value=""
          options={[{ value: "", label: t("teacher.moveTo") }, ...others.map((c) => ({ value: c.id, label: c.name }))]}
          onChange={(to) => to && void move(to)}
        />
      )}
      {confirm ? (
        <div className="nb-stack-sm" role="group" aria-labelledby="nb-manage-confirm">
          <p className="nb-m0" id="nb-manage-confirm">
            {t(own ? "teacher.confirmDelete" : "teacher.confirmRemove", { name: student.name })}
          </p>
          <div className="nb-row nb-wrap">
            <button
              type="button"
              className="nb-btn nb-btn-again nb-w-auto"
              // The question is said with the first button, which takes focus as it shows.
              autoFocus
              aria-describedby="nb-manage-confirm"
              onClick={() => void remove()}
            >
              {t(own ? "teacher.delete" : "teacher.remove")}
            </button>
            <button type="button" className="nb-btn nb-btn-quiet" onClick={() => setConfirm(false)}>
              {t("teacher.cancel")}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="nb-btn nb-btn-quiet nb-btn-risk nb-w-auto nb-self-start"
          aria-label={t(own ? "teacher.deleteStudent" : "teacher.confirmRemove", { name: student.name })}
          onClick={() => setConfirm(true)}
        >
          {t(own ? "teacher.delete" : "teacher.remove")}
        </button>
      )}
      {error && (
        <p className="nb-error nb-m0" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
