"use client";

import { Dialog } from "@/components/book/dialog";
import { avatarImage, PEOPLE_AVATARS } from "@/modules/avatars";

import { useT } from "./app-data";

/** A row of person avatars to pick from, one radio each; `value` is the picked key, or null. */
export function PersonAvatars({
  keys,
  value,
  onPick,
  label,
}: {
  keys: string[];
  value: string | null;
  onPick: (key: string) => void;
  label: string;
}) {
  const t = useT();
  return (
    <div className="nb-faces" role="radiogroup" aria-label={label}>
      {keys.map((k, i) => (
        <button
          key={k}
          type="button"
          role="radio"
          className="nb-face nb-tr-press"
          aria-checked={value === k}
          aria-label={t("avatar.personN", { n: t.num(i + 1) })}
          onClick={() => onPick(k)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture */}
          <img src={avatarImage(k)} alt="" width={72} height={72} />
        </button>
      ))}
    </div>
  );
}

/**
 * A grown-up picks their avatar: teachers' and parents' faces, or their initial again. Saved in the account at once
 * (`/api/v1/me/avatar`); `onPick` gets the new value as soon as it is chosen.
 */
export function AdultAvatarDialog({
  value,
  onPick,
  onClose,
}: {
  value: string | null;
  onPick: (key: string | null) => void;
  onClose: () => void;
}) {
  const t = useT();
  const choose = (key: string | null) => {
    onPick(key);
    void fetch("/api/v1/me/avatar", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ avatar: key }),
    }).catch(() => {});
  };
  return (
    <Dialog
      title={t("avatar.pickTitle")}
      icon="profile"
      list
      onClose={onClose}
      actions={
        <>
          {value && (
            <button
              type="button"
              className="nb-btn nb-btn-quiet nb-w-auto"
              onClick={() => choose(null)}
            >
              {t("avatar.useInitial")}
            </button>
          )}
          <button
            type="button"
            className="nb-btn nb-btn-primary nb-w-auto"
            onClick={onClose}
          >
            {t("avatar.done")}
          </button>
        </>
      }
    >
      <p className="nb-muted">{t("avatar.pickIntro")}</p>
      <h3 className="nb-faces-head">{t("avatar.teachers")}</h3>
      <PersonAvatars
        keys={PEOPLE_AVATARS.teachers}
        value={value}
        onPick={choose}
        label={t("avatar.teachers")}
      />
      <h3 className="nb-faces-head">{t("avatar.parents")}</h3>
      <PersonAvatars
        keys={PEOPLE_AVATARS.parents}
        value={value}
        onPick={choose}
        label={t("avatar.parents")}
      />
    </Dialog>
  );
}
