"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { useT } from "@/components/app/app-data";
import { Seg } from "@/components/book/controls";

/** The period a page of figures counts, kept in its link (`?days=`), so the server counts it again. */
export function DaysPicker({ label, days, options }: { label: string; days: number; options: number[] }) {
  const t = useT();
  const router = useRouter();
  const path = usePathname();
  const [busy, start] = useTransition();
  return (
    <div aria-busy={busy}>
      <Seg
        label={label}
        value={String(days)}
        onChange={(d) => start(() => router.replace(`${path}?days=${d}`, { scroll: false }))}
        options={options.map((n) => ({
          value: String(n),
          label: n === 1 ? t("admin.day") : t("admin.days", { n }),
        }))}
      />
    </div>
  );
}
