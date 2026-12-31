import { useT } from "@/components/app/app-data";

import styles from "./games.module.css";
import { Star } from "./shapes";

export function Score({ score }: { score: number }) {
  const t = useT();
  return (
    <span className={styles.score} dir="auto">
      <Star />
      {t("try.score")} <b>{t.num(score)}</b>
    </span>
  );
}
