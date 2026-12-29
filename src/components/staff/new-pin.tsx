"use client";

import { useState } from "react";

import { useT } from "@/components/app/app-data";
import { Clay } from "@/components/book/clay";
import { PinInput } from "@/components/book/controls";
import { Dialog } from "@/components/book/dialog";
import { Button } from "@/components/book/ui";

/** Setting a student's new PIN. The old one is never shown: it is kept only as a hash. */
export function NewPin({ url, onClose }: { url: string; onClose: () => void }) {
  const t = useT();
  const [pin, setPin] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setNote(null);
    if (!/^\d{4,6}$/.test(pin)) return setNote(t("teacher.pinRule"));
    const r = await fetch(url, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pin }),
    }).catch(() => null);
    setNote(t(r?.ok ? "report.pinSaved" : "report.failed"));
    if (r?.ok) setSaved(true);
  };
  return (
    <Dialog title={t("report.newPin")} onClose={onClose}>
      <form className="nb-stack" onSubmit={save} noValidate>
        <Clay name="pencil" width={64} className="nb-self-center" />
        <p className="nb-muted nb-m0">{t("report.pinHelp")}</p>
        <label className="nb-field">
          <span className="nb-label">{t("report.pinLabel")}</span>
          <PinInput value={pin} onChange={setPin} autoFocus />
        </label>
        <p className="nb-m0" role="status">
          {note}
        </p>
        <div className="nb-dialog-actions">
          {!saved && (
            <Button kind="primary" type="submit">
              {t("report.savePin")}
            </Button>
          )}
          <Button kind="quiet" onClick={onClose}>
            {t(saved ? "keys.close" : "teacher.cancel")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
