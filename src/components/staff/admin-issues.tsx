"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";

import { useAgo } from "@/components/app/ago";
import { announce } from "@/components/app/announce";
import { useApp, useT } from "@/components/app/app-data";
import { Seg } from "@/components/book/controls";
import { PageHead, Pagination, Tag, usePages } from "@/components/book/parts";
import { Button, Note } from "@/components/book/ui";
import type { IssueRow } from "@/modules/issues/service";
import { ISSUE_KINDS, ISSUE_STATUSES, type IssueStatus, REPLY_MAX } from "@/modules/issues/shared";

type Show = IssueStatus | "all";
const TONE: Record<IssueStatus, string> = { new: "pink", working: "yellow", done: "lime" };

/**
 * The problem reports (the AdminIssues board): the list, newest first, with filters by status and kind, and beside it
 * the picked report with its page, picture and details, and the answer to the teacher who sent it.
 */
export function AdminIssues({ rows }: { rows: IssueRow[] }) {
  const t = useT();
  const { ago } = useAgo();
  const asked = useSearchParams().get("report");
  const [status, setStatus] = useState<Record<string, IssueStatus>>({});
  const [show, setShow] = useState<Show>(() => {
    const first = rows.find((r) => r.id === asked);
    return first ? first.status : rows.some((r) => r.status === "new") ? "new" : "all";
  });
  const [kind, setKind] = useState<string>("all");
  const [picked, setPicked] = useState(asked);
  const detail = useRef<HTMLDivElement>(null);
  const statusOf = (r: IssueRow) => status[r.id] ?? r.status;
  const count = (s: Show) => rows.filter((r) => s === "all" || statusOf(r) === s).length;
  const open = rows.find((r) => r.id === picked);
  // The open report stays in the list after its status changes, so it does not vanish under the reader.
  const shown = rows.filter(
    (r) => r === open || ((show === "all" || statusOf(r) === show) && (kind === "all" || r.kind === kind)),
  );
  const page = usePages(shown, `${show} ${kind}`);
  const current = open ?? shown[0];
  const filter = (act: () => void) => {
    setPicked(null);
    act();
  };
  const pick = (id: string) => {
    setPicked(id);
    // On a narrow page the report is under the list: go to it.
    requestAnimationFrame(() => {
      const el = detail.current;
      if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) el.scrollIntoView({ block: "start" });
      el?.focus({ preventScroll: true });
    });
  };
  return (
    <div className="nb-stack-lg">
      <PageHead bare title={t("issues.title")} intro={t("issues.intro")}>
        <div className="nb-stack nb-issue-filters">
          <Seg
            label={t("issues.show")}
            wide
            value={show}
            onChange={(v) => filter(() => setShow(v))}
            options={[
              ...ISSUE_STATUSES.map((s) => ({
                value: s as Show,
                label: `${t(`issues.status.${s}`)} (${t.num(count(s))})`,
              })),
              { value: "all", label: t("issues.all", { n: t.num(count("all")) }) },
            ]}
          />
          <Seg
            label={t("issues.kindFilter")}
            wide
            value={kind}
            onChange={(v) => filter(() => setKind(v))}
            options={[
              { value: "all", label: t("issues.kindAll") },
              ...ISSUE_KINDS.map((k) => ({ value: k as string, label: t(`report.kind.${k}`) })),
            ]}
          />
        </div>
      </PageHead>
      {current ? (
        <div className="nb-issues">
          <div className="nb-stack">
          <ul className="nb-plain nb-stack nb-issue-list">
            {page.rows.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="nb-issue-pick nb-tr-press"
                  aria-current={r === current ? "true" : undefined}
                  onClick={() => pick(r.id)}
                >
                  <span className="nb-spread">
                    <Tag palette={TONE[statusOf(r)]}>{t(`issues.status.${statusOf(r)}`)}</Tag>
                    <span className="nb-muted nb-small">{ago(r.createdAt, true)}</span>
                  </span>
                  <b>
                    <bdi>{r.description || t("issues.noDesc")}</bdi>
                  </b>
                  <span className="nb-muted nb-small">
                    {t("issues.number", { n: t.num(r.number) })} · {t(`report.kind.${r.kind}`)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Pagination {...page.pager} label={t("staff.issues")} />
          </div>
          <div ref={detail} tabIndex={-1} className="nb-issue-detail">
            <Issue
              key={current.id}
              row={current}
              status={statusOf(current)}
              onStatus={(s) => {
                setPicked(current.id);
                setStatus((m) => ({ ...m, [current.id]: s }));
              }}
            />
          </div>
        </div>
      ) : (
        <p className="nb-muted nb-m0">{t("issues.empty")}</p>
      )}
    </div>
  );
}

function Issue({ row, status, onStatus }: { row: IssueRow; status: IssueStatus; onStatus: (s: IssueStatus) => void }) {
  const t = useT();
  const router = useRouter();
  const { locale } = useApp();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [reply, setReply] = useState(() => t("issues.replyStart", { n: t.num(row.number) }));
  const when = new Intl.DateTimeFormat(locale.code, { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(row.createdAt),
  );
  const change = async (s: IssueStatus, words?: string) => {
    if (s === status && !words) return;
    const prev = status;
    onStatus(s);
    setFailed(false);
    setBusy(true);
    const res = await fetch(`/api/v1/admin/issues/${row.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: s, reply: words }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      if (words) setSent(true);
      // The count of new reports in the menu follows.
      router.refresh();
      return announce(t(words ? "issues.replied" : "issues.saved"));
    }
    onStatus(prev);
    setFailed(true);
    announce(t("issues.failed"));
  };
  const details = Object.entries(row.context).filter(([, v]) => v !== null && v !== "");
  return (
    <article className="nb-card nb-issue">
      <div className="nb-spread">
        <h2 className="nb-h3 nb-m0">
          {t("issues.number", { n: t.num(row.number) })} · {t(`report.kind.${row.kind}`)}
        </h2>
        <time className="nb-muted nb-small" dateTime={row.createdAt}>
          {when}
        </time>
      </div>
      <p className={`nb-m0 nb-issue-text${row.description ? "" : " nb-muted"}`}>
        <bdi>{row.description || t("issues.noDesc")}</bdi>
      </p>
      <dl className="nb-issue-facts">
        <dt>{t("issues.page")}</dt>
        <dd>
          <a href={row.pageUrl} dir="ltr">
            {row.pageUrl}
          </a>
        </dd>
        <dt>{t("issues.reporter")}</dt>
        <dd>
          {row.reporter ? `${row.reporter}${row.reporterRole ? ` (${t(`issues.role.${row.reporterRole}`)})` : ""}` : t("issues.anonymous")}
        </dd>
        {row.contact && (
          <>
            <dt>{t("issues.contact")}</dt>
            <dd>
              <a href={`mailto:${row.contact}`} dir="ltr">
                {row.contact}
              </a>
            </dd>
          </>
        )}
      </dl>
      {row.hasImage && (
        <figure className="nb-m0 nb-issue-shot">
          <a href={`/api/v1/admin/issues/${row.id}/image`} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/v1/admin/issues/${row.id}/image`} alt={t("issues.shot")} loading="lazy" />
          </a>
        </figure>
      )}
      {details.length > 0 && (
        <details>
          <summary>{t("issues.details")}</summary>
          <dl className="nb-issue-facts" dir="ltr">
            {details.map(([k, v]) => (
              <div key={k} className="nb-contents">
                <dt>{k}</dt>
                <dd>{String(v)}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <Seg
        label={t("issues.status")}
        showLabel
        value={status}
        onChange={(s) => void change(s)}
        options={ISSUE_STATUSES.map((s) => ({ value: s, label: t(`issues.status.${s}`) }))}
      />
      {sent ? (
        <Note icon="check">{t("issues.replied")}</Note>
      ) : row.canReply ? (
        <>
          <label className="nb-field">
            <span className="nb-label">{t("issues.reply")}</span>
            <textarea
              className="nb-input"
              dir="auto"
              rows={3}
              maxLength={REPLY_MAX}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
            />
            <span className="nb-muted nb-small">{t("issues.replyHint")}</span>
          </label>
          <div className="nb-row nb-row-btns">
            <Button
              kind="primary"
              icon="share"
              disabled={busy || !reply.trim()}
              onClick={() => void change("done", reply.trim())}
            >
              {t("issues.replySend")}
            </Button>
            {status !== "done" && (
              <Button disabled={busy} onClick={() => void change("done")}>
                {t("issues.closeOnly")}
              </Button>
            )}
          </div>
        </>
      ) : (
        <Note>{t(row.contact ? "issues.replyMail" : "issues.replyNone")}</Note>
      )}
      {failed && (
        <p className="nb-m0 nb-error" role="alert">
          {t("issues.failed")}
        </p>
      )}
    </article>
  );
}
