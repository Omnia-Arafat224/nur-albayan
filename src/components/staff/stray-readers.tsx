"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { announce } from "@/components/app/announce";
import { useT } from "@/components/app/app-data";
import { Select } from "@/components/book/controls";
import { Dialog } from "@/components/book/dialog";
import { Button, Chip, Note } from "@/components/book/ui";

/** The readers this device was told "not now" about: asked again only when a new one reads. */
const SEEN_KEY = "nb-stray-readers-seen";
const seenNow = () => localStorage.getItem(SEEN_KEY) ?? "";
const listen = (on: () => void) => {
  window.addEventListener("storage", on);
  return () => window.removeEventListener("storage", on);
};

/**
 * For a teacher with classes: readers on their own device who read but are in no class. The teacher picks the real
 * students among them and adds them to a class; it only adds, so their reading stays as it is. A reader left out
 * (often the teacher reading themself) stays on the device, as before.
 */
export function StrayReaders({
  readers,
  classes,
  current,
}: {
  readers: { id: string; name: string }[];
  classes: { id: string; name: string }[];
  current: string;
}) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const seen = useSyncExternalStore(listen, seenNow, () => null);
  const [picked, setPicked] = useState<string[]>(() => readers.map((r) => r.id));
  const [to, setTo] = useState(classes.some((c) => c.id === current) ? current : (classes[0]?.id ?? ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const fresh = seen === null ? [] : readers.filter((r) => !seen.split(",").includes(r.id));
  if (hidden || !fresh.length || !classes.length) return null;
  const later = () => {
    localStorage.setItem(SEEN_KEY, [...new Set([...(seen ?? "").split(",").filter(Boolean), ...readers.map((r) => r.id)])].join(","));
    setHidden(true);
  };
  const add = async () => {
    setBusy(true);
    setError(false);
    const r = await fetch(`/api/v1/classrooms/${to}/readers`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ studentIds: picked }),
    }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return setError(true);
    announce(t("readers.added", { n: t.num(picked.length) }));
    setOpen(false);
    router.refresh();
  };
  return (
    <div className="nb-stray nb-no-print">
      <Note icon="profile">{t("readers.found", { n: t.num(readers.length) })}</Note>
      <span className="nb-row">
        <Button kind="primary" className="nb-w-auto" onClick={() => setOpen(true)}>
          {t("readers.addTitle")}
        </Button>
        <Button kind="quiet" className="nb-w-auto" onClick={later}>
          {t("readers.notNow")}
        </Button>
      </span>
      {open && (
        <Dialog
          title={t("readers.addTitle")}
          icon="profile"
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button kind="primary" disabled={busy || !picked.length || !to} onClick={() => void add()}>
                {t("readers.addYes", { n: t.num(picked.length) })}
              </Button>
              <Button onClick={() => setOpen(false)}>{t("teacher.cancel")}</Button>
            </>
          }
        >
          <p className="nb-m0">{t("readers.addText")}</p>
          <div className="nb-chips">
            {readers.map((r) => (
              <Chip
                key={r.id}
                pressed={picked.includes(r.id)}
                onChange={(on) => setPicked((p) => (on ? [...p, r.id] : p.filter((x) => x !== r.id)))}
              >
                <bdi>{r.name}</bdi>
              </Chip>
            ))}
          </div>
          <Select
            label={t("readers.toClass")}
            value={to}
            onChange={setTo}
            options={classes.map((c) => ({ value: c.id, label: c.name }))}
          />
          {error && (
            <p className="nb-error nb-m0" role="alert">
              {t("readers.addFailed")}
            </p>
          )}
        </Dialog>
      )}
    </div>
  );
}
