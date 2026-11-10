import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  ScanText,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { processDocument } from "@/app/actions/documents";
import { LocalTime } from "@/components/app/local-time";
import { ActionButton } from "@/components/ui/action-button";
import { Alert } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/button";
import { cn, delay } from "@/lib/cn";
import {
  PAGES_PER_VIEW,
  getCurrentUser,
  getDocument,
  getDocumentPages,
  getOrganization,
} from "@/lib/dal";
import {
  FILE_TYPES,
  formatBytes,
  isPending,
  processingErrorMessage,
} from "@/lib/documents";
import { can } from "@/lib/organizations";
import type { DocumentItem, Organization } from "@/lib/types";

import { FileTypeIcon } from "../file-type-icon";
import { ProcessingWatcher } from "../processing-watcher";
import { StatusBadge } from "../status-badge";

export const metadata: Metadata = { title: "Document" };

type Props =
  PageProps<"/organizations/[organizationId]/documents/[documentId]">;

export default function DocumentPage({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04]" />
      }
    >
      <DocumentView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function DocumentView({ params, searchParams }: Props) {
  const [{ organizationId, documentId }, sp] = await Promise.all([
    params,
    searchParams,
  ]);
  const [org, user] = await Promise.all([
    getOrganization(organizationId),
    getCurrentUser(),
  ]);
  const document = await getDocument(org.id, documentId);
  const mine = document.uploaded_by?.id === user.id;
  const canModify =
    can(org, "documents:manage") || (mine && can(org, "documents:upload"));
  const view = Math.max(
    1,
    Number(typeof sp.view === "string" ? sp.view : 1) || 1,
  );
  const downloadUrl = `/api/organizations/${org.id}/documents/${document.id}/download`;

  return (
    <div className="space-y-6">
      <ProcessingWatcher active={isPending(document.status)} />

      <Link
        href={`/organizations/${org.id}/documents`}
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Documents
      </Link>

      <section
        className="glass animate-in rounded-3xl p-6 sm:p-8"
        aria-labelledby="doc-title"
      >
        <div className="flex flex-wrap items-start gap-5">
          <FileTypeIcon type={document.file_type} />
          <div className="min-w-0 flex-1">
            <h2
              id="doc-title"
              className="text-2xl font-medium break-words text-white"
            >
              {document.title}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge document={document} />
              {document.category && (
                <span className="rounded-full border border-white/10 px-2 py-px text-[11px] text-zinc-300">
                  {document.category}
                </span>
              )}
            </div>
            {document.description && (
              <p className="mt-3 max-w-2xl text-sm text-zinc-400">
                {document.description}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {canModify && document.status !== "processing" && (
              <ActionButton
                action={processDocument.bind(null, org.id, document.id)}
                pendingLabel="Queuing…"
                icon={<RefreshCw className="size-3.5" />}
                className="h-10 rounded-xl px-4 text-sm"
              >
                {document.status === "failed" ? "Try again" : "Process again"}
              </ActionButton>
            )}
            <a
              href={downloadUrl}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[linear-gradient(110deg,#c9c1ff_0%,#e98bf5_50%,#8ff3e1_100%)] px-4 text-sm font-medium text-[#0b0717]"
            >
              <Download className="size-4" />
              Download
            </a>
          </div>
        </div>

        <dl className="mt-6 grid gap-x-6 gap-y-3 border-t border-white/[0.06] pt-6 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Info label="File">{document.original_filename}</Info>
          <Info label="Type · size">
            {FILE_TYPES[document.file_type].label} ·{" "}
            {formatBytes(document.size_bytes)}
          </Info>
          <Info label="Uploaded">
            <LocalTime iso={document.created_at} mode="date" /> by{" "}
            {document.uploaded_by
              ? mine
                ? "you"
                : document.uploaded_by.full_name
              : "a former member"}
          </Info>
          <Info label="Processed">
            {document.processed_at ? (
              <LocalTime iso={document.processed_at} mode="relative" />
            ) : (
              "—"
            )}
          </Info>
          {document.extracted_metadata?.title && (
            <Info label="Title inside the file">
              {document.extracted_metadata.title}
            </Info>
          )}
          {document.extracted_metadata?.author && (
            <Info label="Author">{document.extracted_metadata.author}</Info>
          )}
          {document.char_count !== null && (
            <Info label="Extracted text">
              {document.char_count.toLocaleString("en-US")} characters
            </Info>
          )}
          {!!document.extracted_metadata?.ocr_pages && (
            <Info label="Scanned pages">
              {document.extracted_metadata.ocr_pages} read with OCR
            </Info>
          )}
        </dl>
      </section>

      <TextSection org={org} document={document} view={view} />
    </div>
  );
}

async function TextSection({
  org,
  document,
  view,
}: {
  org: Organization;
  document: DocumentItem;
  view: number;
}) {
  if (document.status === "failed")
    return (
      <Alert tone="error" title="This document couldn't be read">
        {processingErrorMessage(document.processing_error)}
      </Alert>
    );

  if (isPending(document.status))
    return (
      <section
        className="glass animate-in flex items-center gap-4 rounded-3xl p-6"
        style={delay(100)}
      >
        <span className="text-amber bg-amber/10 grid size-10 place-items-center rounded-xl">
          <Spinner className="size-4" />
        </span>
        <div>
          <p className="font-medium text-white">
            {document.status === "uploaded"
              ? "Waiting for a worker…"
              : "Reading this document…"}
          </p>
          <p className="text-sm text-zinc-400">
            The text appears here automatically when it&apos;s ready.
          </p>
        </div>
      </section>
    );

  const pages = await getDocumentPages(org.id, document.id, view);
  const views = Math.ceil(pages.total / PAGES_PER_VIEW);
  const unit = document.page_kind === "section" ? "Section" : "Page";
  const viewHref = (target: number) =>
    `/organizations/${org.id}/documents/${document.id}${target > 1 ? `?view=${target}` : ""}`;

  return (
    <section aria-labelledby="text-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="text-title" className="text-lg font-medium text-white">
          Extracted text
        </h2>
        <p className="text-[13px] text-zinc-500">
          What the assistant will read · {pages.total} {unit.toLowerCase()}
          {pages.total === 1 ? "" : "s"}
        </p>
      </div>

      <ol className="space-y-3">
        {pages.items.map((page, index) => (
          <li
            key={page.page_number}
            id={`page-${page.page_number}`}
            className="glass animate-in target:ring-iris/60 scroll-mt-6 rounded-2xl p-5 target:ring-2"
            style={delay(60 + index * 40)}
          >
            <div className="mb-3 flex items-center gap-2 text-[12px]">
              <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-medium text-zinc-200">
                {unit} {page.page_number}
              </span>
              {page.ocr && (
                <span
                  className="bg-amber/10 text-amber inline-flex items-center gap-1 rounded-md px-2 py-0.5"
                  title="Read from a scanned image: may contain recognition mistakes"
                >
                  <ScanText className="size-3" /> Read from a scan
                </span>
              )}
              <span className="ml-auto text-zinc-500">
                {page.char_count.toLocaleString("en-US")} chars
              </span>
            </div>
            {page.text ? (
              <p className="text-[14px] leading-relaxed whitespace-pre-wrap text-zinc-300">
                {page.text}
              </p>
            ) : (
              <p className="text-[13px] text-zinc-500 italic">
                No text on this {unit.toLowerCase()}.
              </p>
            )}
          </li>
        ))}
      </ol>

      {views > 1 && (
        <nav
          aria-label="Text pages"
          className="flex items-center justify-between"
        >
          <PagerLink href={view > 1 ? viewHref(view - 1) : null}>
            <ChevronLeft className="size-4" /> Previous
          </PagerLink>
          <span className="text-sm text-zinc-500">
            {unit}s {(view - 1) * PAGES_PER_VIEW + 1}–
            {Math.min(view * PAGES_PER_VIEW, pages.total)} of {pages.total}
          </span>
          <PagerLink href={view < views ? viewHref(view + 1) : null}>
            Next <ChevronRight className="size-4" />
          </PagerLink>
        </nav>
      )}
    </section>
  );
}

function PagerLink({
  href,
  children,
}: {
  href: string | null;
  children: ReactNode;
}) {
  const style =
    "inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 px-3 text-sm";
  return href ? (
    <Link
      href={href}
      className={cn(style, "text-zinc-200 hover:bg-white/[0.05]")}
    >
      {children}
    </Link>
  ) : (
    <span className={cn(style, "invisible")}>{children}</span>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-zinc-500">{label}</dt>
      <dd className="truncate text-zinc-200">{children}</dd>
    </div>
  );
}
