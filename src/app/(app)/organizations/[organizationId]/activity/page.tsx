import { Bot, History } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LocalTime } from "@/components/app/local-time";
import { cn } from "@/lib/cn";
import { getAuditLogs, getOrganization } from "@/lib/dal";
import { can, describeAudit } from "@/lib/organizations";
import type { AuditLogItem } from "@/lib/types";

export const metadata: Metadata = { title: "Activity" };

type Props = PageProps<"/organizations/[organizationId]/activity">;

const FILTERS = [
  { id: "", label: "All" },
  { id: "member.", label: "Members" },
  { id: "invitation.", label: "Invitations" },
  { id: "document.", label: "Documents" },
  { id: "billing.", label: "Billing" },
  { id: "organization.", label: "Organization" },
];

export default function ActivityPage({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04]" />
      }
    >
      <Activity params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Activity({ params, searchParams }: Props) {
  const [{ organizationId }, query] = await Promise.all([params, searchParams]);
  const org = await getOrganization(organizationId);
  if (!can(org, "audit:read")) notFound();

  const action =
    typeof query.action === "string" &&
    FILTERS.some((f) => f.id === query.action)
      ? query.action
      : "";
  const page = Math.max(1, Number(query.page) || 1);
  const logs = await getAuditLogs(org.id, { page, action: action || undefined });
  const pages = Math.max(1, Math.ceil(logs.total / logs.limit));
  const base = `/organizations/${org.id}/activity`;
  const href = (next: { action?: string; page?: number }) => {
    const params = new URLSearchParams();
    const a = next.action ?? action;
    if (a) params.set("action", a);
    if ((next.page ?? 1) > 1) params.set("page", String(next.page));
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  };

  return (
    <section
      className="glass animate-in rounded-3xl p-6 sm:p-8"
      aria-labelledby="activity-title"
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="bg-iris/10 text-iris-soft ring-iris/20 grid size-10 shrink-0 place-items-center rounded-xl ring-1">
            <History className="size-[18px]" />
          </span>
          <div>
            <h2 id="activity-title" className="text-lg font-medium text-white">
              Activity log
            </h2>
            <p className="text-sm text-zinc-400">
              Who did what, and when. Kept for one year. Only owners see it.
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Filter activity" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.id || "all"}
            href={href({ action: f.id, page: 1 })}
            aria-current={f.id === action ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              f.id === action
                ? "border-iris/40 bg-iris/10 text-white"
                : "border-white/10 text-zinc-400 hover:text-white",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {logs.items.length === 0 ? (
        <p className="text-sm text-zinc-500">Nothing here yet.</p>
      ) : (
        <ol className="divide-y divide-white/[0.06]" aria-label="Activity">
          {logs.items.map((item) => (
            <Entry key={item.id} item={item} />
          ))}
        </ol>
      )}

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm text-zinc-400">
          <span>
            Page {page} of {pages}
          </span>
          <div className="flex gap-3">
            {page > 1 && (
              <Link href={href({ page: page - 1 })} className="hover:text-white">
                ← Newer
              </Link>
            )}
            {page < pages && (
              <Link href={href({ page: page + 1 })} className="hover:text-white">
                Older →
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Entry({ item }: { item: AuditLogItem }) {
  const detail = summary(item);
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3 text-sm">
      <span className="text-white">
        {item.actor ? (
          item.actor.full_name
        ) : (
          <span className="inline-flex items-center gap-1 text-zinc-400">
            <Bot className="size-3.5" /> System
          </span>
        )}
      </span>
      <span className="text-zinc-300">{describeAudit(item.action)}</span>
      {detail && <span className="text-zinc-500">· {detail}</span>}
      <span className="ml-auto text-xs text-zinc-500">
        <LocalTime iso={item.created_at} mode="datetime" />
      </span>
    </li>
  );
}

/** A short, human summary of the details we store (never secrets). */
function summary(item: AuditLogItem): string | null {
  const d = item.details ?? {};
  const str = (v: unknown) => (typeof v === "string" ? v : null);
  if (str(d.from) && str(d.to)) return `${d.from} → ${d.to}`;
  if (str(d.title)) return `“${d.title}”`;
  if (item.target_type === "email" && item.target_id)
    return `${item.target_id}${str(d.role) ? ` as ${d.role}` : ""}`;
  if (str(d.plan)) return `plan: ${d.plan}`;
  if (str(d.role)) return `role: ${d.role}`;
  return null;
}
