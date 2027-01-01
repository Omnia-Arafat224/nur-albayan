"use client";

import { useState } from "react";

import { useT } from "@/components/app/app-data";
import { announce } from "@/components/app/announce";
import { deleteReader } from "@/components/app/sync";
import { Dialog } from "@/components/book/dialog";
import { Icon } from "@/components/book/icon";
import { Button } from "@/components/book/ui";
import { forgetClassStudents } from "@/components/screens/class-reading";

type Student = { id: string; name: string };

/** Asks once before a teacher's student is deleted from their list, their classes and every device of theirs. */
export function DeleteStudentDialog({
  student,
  onClose,
  onDone,
  child = false,
}: {
  student: Student;
  /** A parent's child, who is in no class of theirs. */
  child?: boolean;
  onClose: () => void;
  onDone?: () => void;
}) {
  const t = useT();
  const [state, setState] = useState<"ask" | "busy" | "failed">("ask");
  const go = async () => {
    setState("busy");
    if (!(await deleteReader(student.id))) return setState("failed");
    forgetClassStudents();
    announce(t("teacher.deleted", { name: student.name }));
    onClose();
    onDone?.();
  };
  return (
    <Dialog
      title={t("teacher.deleteStudent", { name: student.name })}
      icon="trash"
      onClose={onClose}
      actions={
        <>
          <Button kind="quiet" onClick={onClose}>
            {t("teacher.cancel")}
          </Button>
          <Button
            kind="danger"
            disabled={state === "busy"}
            onClick={() => void go()}
          >
            {t("teacher.delete")}
          </Button>
        </>
      }
    >
      <p className="nb-m0">
        {t(child ? "parent.confirmDelete" : "teacher.confirmDelete", {
          name: student.name,
        })}
      </p>
      {state === "failed" && (
        <p className="nb-error nb-m0" role="alert">
          {t("classes.failed")}
        </p>
      )}
    </Dialog>
  );
}

/** The button that opens it: an icon in a row of the students' table, or with its word on the student's page. */
export function DeleteStudent({
  student,
  word = false,
  child = false,
  onDone,
}: {
  student: Student;
  word?: boolean;
  child?: boolean;
  onDone?: () => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const name = t("teacher.deleteStudent", { name: student.name });
  return (
    <>
      <button
        type="button"
        className={
          word
            ? "nb-btn nb-btn-danger nb-w-auto nb-adult nb-no-print"
            : "nb-row-delete nb-tr-press"
        }
        aria-label={name}
        title={name}
        onClick={() => setOpen(true)}
      >
        <Icon name="trash" size={word ? 20 : 22} />{" "}
        {word && t(child ? "parent.delete" : "teacher.delete")}
      </button>
      {open && (
        <DeleteStudentDialog
          child={child}
          student={student}
          onClose={() => setOpen(false)}
          onDone={onDone}
        />
      )}
    </>
  );
}
