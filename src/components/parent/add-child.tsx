"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { announce } from "@/components/app/announce";
import { useApp, useT } from "@/components/app/app-data";
import { PersonAvatars } from "@/components/app/avatar-picker";
import { addProfile } from "@/components/app/profiles";
import { readWithStudent } from "@/components/app/sync";
import { PinInput } from "@/components/book/controls";
import { Dialog } from "@/components/book/dialog";
import { Icon } from "@/components/book/icon";
import { bookMap } from "@/components/screens/journey";
import { initialOf } from "@/lib/initial";
import { readDevice } from "@/modules/progress/store";

import { refreshLinked } from "./children";

const STARTS = ["letters", "words", "test"] as const;

/**
 * "Add a child": a new reader of the parent's own (a name, a picture if they like, and where to begin), or a child who
 * already reads in a teacher's class, linked with the card they sign in with.
 */
export function AddChild({
  canLink,
  startLinking = false,
  onClose,
}: {
  canLink: boolean;
  startLinking?: boolean;
  onClose: () => void;
}) {
  const [linking, setLinking] = useState(startLinking);
  return linking ? (
    <LinkChild back={startLinking ? undefined : () => setLinking(false)} onClose={onClose} />
  ) : (
    <NewChild onLink={canLink ? () => setLinking(true) : undefined} onClose={onClose} />
  );
}

function NewChild({ onLink, onClose }: { onLink?: () => void; onClose: () => void }) {
  const { catalog, lessons } = useApp();
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState("");
  const [face, setFace] = useState<string | null>(null);
  const [start, setStart] = useState<(typeof STARTS)[number]>("letters");
  const faces = catalog.avatars.filter((a) => a.kind === "asset" && a.value).map((a) => a.value as string);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const called = name.trim();
    if (!called) return;
    const device = readDevice();
    const colours = catalog.avatarColors;
    // The device keeps the reader at once; the account takes it by itself (see ProgressSync).
    addProfile(
      device,
      catalog,
      called,
      face ? { kind: "asset", value: face } : { kind: "letter", value: initialOf(called) },
      colours[device.profiles.length % Math.max(1, colours.length)],
    );
    announce(t("parent.added", { name: called }));
    onClose();
    // Past the introduction and the alphabet (a page each): the first page of the first full stage.
    const vowels = bookMap(lessons).find((st) => st.units.flatMap((u) => u.pages).length > 1)?.units[0]?.pages[0];
    if (start === "test") router.push(t.href("/placement"));
    if (start === "words" && vowels) router.push(t.href(`/cards/${vowels.bookPage}`));
  };
  return (
    <Dialog title={t("parent.add")} list onClose={onClose}>
      <form className="nb-stack nb-add-child" onSubmit={add}>
        <label className="nb-field">
          <span className="nb-label">{t("parent.childName")}</span>
          <input
            className="nb-input"
            dir="auto"
            name="child"
            autoComplete="off"
            autoFocus
            required
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {faces.length > 0 && (
          <div className="nb-field">
            <span className="nb-label">{t("parent.childFace")}</span>
            <PersonAvatars
              keys={faces}
              value={face}
              label={t("parent.childFace")}
              onPick={(k) => setFace(k === face ? null : k)}
            />
          </div>
        )}
        <fieldset className="nb-starts">
          <legend className="nb-label">{t("parent.startFrom")}</legend>
          {STARTS.map((k) => (
            <label key={k}>
              <input type="radio" name="start" value={k} checked={start === k} onChange={() => setStart(k)} />
              <span>
                <b>{t(`parent.start.${k}`)}</b>
                <small>{t(`parent.start.${k}Text`)}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <button type="submit" className="nb-btn nb-btn-primary">
          {t("parent.addDo")}
        </button>
        <p className="nb-muted nb-small nb-m0">{t("parent.addSaved")}</p>
      </form>
      {onLink && (
        <button type="button" className="nb-entry-link" onClick={onLink}>
          {t("parent.classAsk")} {t("parent.link")}
        </button>
      )}
    </Dialog>
  );
}

function LinkChild({ back, onClose }: { back?: () => void; onClose: () => void }) {
  const t = useT();
  const [form, setForm] = useState({ joinCode: "", username: "", pin: "" });
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  const link = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ busy: true });
    const r = await fetch("/api/v1/me/children", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    }).catch(() => null);
    if (!r?.ok) {
      setForm((f) => ({ ...f, pin: "" }));
      return setState({
        error:
          r?.status === 429
            ? "student.locked"
            : r?.status === 422 || r?.status === 400
              ? "student.wrong"
              : "entry.noAnswer",
      });
    }
    const { studentId } = (await r.json()) as { studentId: string };
    void refreshLinked();
    // Their record comes to this device as one of the parent's readers.
    if (await readWithStudent({ classroomId: "", className: "", studentId }, true)) onClose();
    else setState({ error: "parent.linkOpen" });
  };
  return (
    <Dialog title={t("parent.link")} back={back} onClose={onClose}>
      <form className="nb-stack nb-add-child" onSubmit={link}>
        <p className="nb-muted nb-m0">{t("parent.linkIntro")}</p>
        <label className="nb-field">
          <span className="nb-label">{t("student.code")}</span>
          <input
            className="nb-input nb-input-code"
            dir="ltr"
            lang="en"
            name="classCode"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            required
            minLength={4}
            maxLength={12}
            value={form.joinCode}
            onChange={(e) => setForm({ ...form, joinCode: e.target.value })}
          />
        </label>
        <label className="nb-field">
          <span className="nb-label">{t("student.username")}</span>
          {/* The child's name and PIN, not the parent's own: a password manager is not asked to keep them. */}
          <input
            className="nb-input"
            dir="ltr"
            name="childUsername"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={40}
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </label>
        <label className="nb-field">
          <span className="nb-label">{t("student.pin")}</span>
          <PinInput
            secret
            name="childPin"
            autoComplete="off"
            required
            minLength={4}
            maxLength={6}
            value={form.pin}
            onChange={(pin) => setForm({ ...form, pin })}
          />
        </label>
        {state.error && (
          <p className="nb-error nb-m0" role="alert">
            {t(state.error)}
          </p>
        )}
        <button type="submit" className="nb-btn nb-btn-primary" disabled={state.busy}>
          <Icon name="check" size={20} colours={{ fill: "color.action.ink", line: "color.action.ink" }} />{" "}
          {t(state.busy ? "account.busy" : "parent.linkDo")}
        </button>
      </form>
    </Dialog>
  );
}
