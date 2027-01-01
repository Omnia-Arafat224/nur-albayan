"use client";

import { useState } from "react";

import { useT } from "@/components/app/app-data";
import { announce } from "@/components/app/announce";
import { renameReader } from "@/components/app/sync";
import { Dialog } from "@/components/book/dialog";
import { Icon } from "@/components/book/icon";
import { Button } from "@/components/book/ui";
import { forgetClassStudents } from "@/components/screens/class-reading";

type Student = { id: string; name: string };

/** Changes a student's name everywhere it shows: the account, every device of it, and the homework set for them. */
export function EditStudentDialog({
  student,
  onClose,
  onDone,
}: {
  student: Student;
  onClose: () => void;
  onDone?: () => void;
}) {
  const t = useT();
  const [name, setName] = useState(student.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = name.trim();
    if (!next) return setError(t("homework.needName"));
    if (next === student.name) return onClose();
    setBusy(true);
    setError(null);
    if (!(await renameReader(student.id, next))) {
      setBusy(false);
      return setError(t("classes.failed"));
    }
    forgetClassStudents();
    announce(t("teacher.renamed", { name: next }));
    onClose();
    onDone?.();
  };
  return (
    <Dialog
      title={t("teacher.editStudent", { name: student.name })}
      icon="pen"
      onClose={onClose}
    >
      <form className="nb-stack" onSubmit={(e) => void save(e)} noValidate>
        <label className="nb-field">
          <span className="nb-label">{t("homework.studentName")}</span>
          <input
            className="nb-input"
            value={name}
            maxLength={40}
            autoComplete="off"
            autoFocus
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {error && (
          <p className="nb-error nb-m0" role="alert">
            {error}
          </p>
        )}
        <div className="nb-dialog-actions">
          <Button kind="primary" type="submit" disabled={busy}>
            {t("admin.save")}
          </Button>
          <Button kind="quiet" onClick={onClose}>
            {t("teacher.cancel")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** The button that opens it: an icon in a row of the students' table, or with its word on the student's page. */
export function EditStudent({
  student,
  word = false,
  onDone,
}: {
  student: Student;
  word?: boolean;
  onDone?: () => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const name = t("teacher.editStudent", { name: student.name });
  return (
    <>
      <button
        type="button"
        className={
          word
            ? "nb-btn nb-btn-soft nb-w-auto nb-adult nb-no-print"
            : "nb-row-edit nb-tr-press"
        }
        aria-label={name}
        title={name}
        onClick={() => setOpen(true)}
      >
        <Icon name="pen" size={word ? 20 : 22} /> {word && t("teacher.edit")}
      </button>
      {open && (
        <EditStudentDialog
          student={student}
          onClose={() => setOpen(false)}
          onDone={onDone}
        />
      )}
    </>
  );
}
