/**
 * Document helpers shared by server and client code.
 *
 * The client-side checks only give instant feedback ("that .exe won't
 * work"); the backend checks the real content of every file again.
 */

import type { DocumentStatus, FileType } from "./types";

/** Keep in sync with MAX_UPLOAD_SIZE_MB on the backend. */
export const MAX_UPLOAD_MB = 25;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

export const FILE_TYPES: Record<
  FileType,
  { label: string; extensions: string[]; tone: string }
> = {
  pdf: {
    label: "PDF",
    extensions: [".pdf"],
    tone: "from-rose-400/25 to-rose-500/5 text-rose-200 ring-rose-400/25",
  },
  docx: {
    label: "Word",
    extensions: [".docx"],
    tone: "from-sky-400/25 to-sky-500/5 text-sky-200 ring-sky-400/25",
  },
  txt: {
    label: "Text",
    extensions: [".txt"],
    tone: "from-zinc-300/20 to-zinc-400/5 text-zinc-200 ring-white/15",
  },
  md: {
    label: "Markdown",
    extensions: [".md", ".markdown"],
    tone: "from-iris/30 to-iris/5 text-iris-soft ring-iris/30",
  },
};

/** For <input accept="...">. */
export const ACCEPT = Object.values(FILE_TYPES)
  .flatMap((t) => t.extensions)
  .join(",");

export const STATUS_LABELS: Record<DocumentStatus, string> = {
  uploaded: "Queued",
  processing: "Processing",
  ready: "Ready",
  failed: "Failed",
};

/** Why processing failed (backend reason codes → people words). */
export const PROCESSING_ERRORS: Record<string, string> = {
  encrypted_pdf:
    "This PDF is password-protected. Upload a version without a password.",
  damaged_file: "The file is damaged or can't be read.",
  needs_ocr:
    "This PDF is a scan (images only) and text recognition isn't available.",
  no_text: "No readable text was found in this document.",
  too_many_pages: "This document has too many pages to process.",
  file_missing: "The stored file is missing. Upload it again.",
  processing_failed:
    "Something went wrong while reading this document. Try again.",
};

export function processingErrorMessage(code: string | null): string {
  return (
    (code && PROCESSING_ERRORS[code]) || PROCESSING_ERRORS.processing_failed
  );
}

/** True while a worker still has to (or is about to) process the document. */
export function isPending(status: DocumentStatus): boolean {
  return status === "uploaded" || status === "processing";
}

export function fileTypeOf(filename: string): FileType | null {
  const ext = filename.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
  for (const [type, info] of Object.entries(FILE_TYPES))
    if (info.extensions.includes(ext)) return type as FileType;
  return null;
}

/** Instant check before uploading; undefined = looks fine. */
export function checkFile(file: {
  name: string;
  size: number;
}): string | undefined {
  if (!fileTypeOf(file.name))
    return "Unsupported type. Use PDF, Word (.docx), text or Markdown.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_UPLOAD_BYTES)
    return `Too large (max ${MAX_UPLOAD_MB} MB).`;
}

/** 1536 → "1.5 KB" */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}
