import { FileText } from "lucide-react";

import { cn } from "@/lib/cn";
import { FILE_TYPES, fileTypeOf } from "@/lib/documents";
import type { FileType } from "@/lib/types";

/** A small colored "file" tile with the type label (PDF, Word, ...). */
export function FileTypeIcon({
  type,
  filename,
  size = "md",
}: {
  type?: FileType;
  filename?: string;
  size?: "sm" | "md";
}) {
  const resolved = type ?? (filename ? fileTypeOf(filename) : null);
  const info = resolved ? FILE_TYPES[resolved] : null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center rounded-xl bg-gradient-to-b ring-1",
        size === "sm" ? "size-8" : "size-11",
        info?.tone ?? "from-white/10 to-white/0 text-zinc-400 ring-white/10",
      )}
    >
      <FileText className={size === "sm" ? "size-3.5" : "size-4"} />
      {info && size === "md" && (
        <span className="bg-ink/80 absolute -bottom-1 rounded px-1 text-[8px] font-semibold tracking-wide uppercase">
          {resolved}
        </span>
      )}
    </span>
  );
}
