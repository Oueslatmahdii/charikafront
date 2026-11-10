import { CircleAlert, CircleCheck, Clock } from "lucide-react";

import { Spinner } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { STATUS_LABELS } from "@/lib/documents";
import type { DocumentItem } from "@/lib/types";

/** Processing status as a small pill: Queued · Processing · Ready (N pages) · Failed. */
export function StatusBadge({
  document,
}: {
  document: Pick<DocumentItem, "status" | "page_count" | "page_kind">;
}) {
  const { status, page_count, page_kind } = document;
  const pages =
    status === "ready" && page_count
      ? ` · ${page_count} ${page_kind === "section" ? "section" : "page"}${page_count === 1 ? "" : "s"}`
      : "";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-px text-[11px] font-medium",
        status === "uploaded" && "bg-white/[0.06] text-zinc-300",
        status === "processing" && "bg-amber/10 text-amber",
        status === "ready" && "bg-mint/10 text-mint",
        status === "failed" && "bg-rose-500/15 text-rose-200",
      )}
    >
      {status === "uploaded" && <Clock className="size-3" aria-hidden="true" />}
      {status === "processing" && <Spinner className="size-3" />}
      {status === "ready" && (
        <CircleCheck className="size-3" aria-hidden="true" />
      )}
      {status === "failed" && (
        <CircleAlert className="size-3" aria-hidden="true" />
      )}
      {STATUS_LABELS[status]}
      {pages}
    </span>
  );
}
