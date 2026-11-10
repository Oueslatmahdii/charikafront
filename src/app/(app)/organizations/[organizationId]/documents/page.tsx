import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSearch,
  FolderOpen,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { deleteDocument, processDocument } from "@/app/actions/documents";
import { LocalTime } from "@/components/app/local-time";
import { ActionButton } from "@/components/ui/action-button";
import { Alert } from "@/components/ui/alert";
import { cn, delay } from "@/lib/cn";
import {
  DOCUMENTS_PAGE_SIZE,
  getCurrentUser,
  getDocumentCategories,
  getDocuments,
  getOrganization,
  type DocumentQuery,
} from "@/lib/dal";
import {
  formatBytes,
  isPending,
  processingErrorMessage,
} from "@/lib/documents";
import { can } from "@/lib/organizations";
import type { DocumentItem, Organization, User } from "@/lib/types";

import { DocumentFilters } from "./document-filters";
import { DocumentMenu } from "./document-menu";
import { FileTypeIcon } from "./file-type-icon";
import { ProcessingWatcher } from "./processing-watcher";
import { StatusBadge } from "./status-badge";
import { UploadZone } from "./upload-zone";

export const metadata: Metadata = { title: "Documents" };

type Props = PageProps<"/organizations/[organizationId]/documents">;

export default function DocumentsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<DocumentsSkeleton />}>
      <Documents params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function one(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

async function Documents({ params, searchParams }: Props) {
  const [{ organizationId }, sp] = await Promise.all([params, searchParams]);
  const query: DocumentQuery = {
    q: one(sp.q),
    category: one(sp.category),
    type: one(sp.type),
    sort: one(sp.sort),
    page: Math.max(1, Number(one(sp.page)) || 1),
  };
  const [org, user] = await Promise.all([
    getOrganization(organizationId),
    getCurrentUser(),
  ]);
  const [documents, categories] = await Promise.all([
    getDocuments(org.id, query),
    getDocumentCategories(org.id),
  ]);
  const filtering = Boolean(query.q || query.category || query.type);
  const libraryEmpty = documents.total === 0 && !filtering;
  const categoryNames = categories.map((c) => c.name);
  const anyPending = documents.items.some((d) => isPending(d.status));

  return (
    <div className="space-y-6">
      {/* Live statuses: refresh while something is queued/processing. */}
      <ProcessingWatcher active={anyPending} />
      {sp.error === "download" && (
        <Alert tone="error">
          That document couldn&apos;t be downloaded. It may have been deleted.
        </Alert>
      )}
      {sp.error === "unavailable" && (
        <Alert tone="error">
          We can&apos;t reach the server right now. Please try again.
        </Alert>
      )}

      {can(org, "documents:upload") && (
        <UploadZone
          organizationId={org.id}
          categories={categoryNames}
          large={libraryEmpty}
        />
      )}

      {!libraryEmpty && <DocumentFilters categories={categories} />}

      {documents.items.length > 0 ? (
        <section
          aria-label="Documents"
          className="glass animate-in rounded-3xl p-2"
          style={delay(80)}
        >
          <p className="px-4 pt-3 pb-2 text-[12px] text-zinc-500">
            {documents.total} document{documents.total === 1 ? "" : "s"}
            {filtering && " found"}
          </p>
          <ul className="divide-y divide-white/[0.05]">
            {documents.items.map((document) => (
              <DocumentRow
                key={document.id}
                org={org}
                user={user}
                document={document}
                categories={categoryNames}
              />
            ))}
          </ul>
        </section>
      ) : filtering ? (
        <EmptyState
          icon={<FileSearch />}
          title="No matching documents"
          text="Try another search, or clear the filters."
        />
      ) : (
        !can(org, "documents:upload") && (
          <EmptyState
            icon={<FolderOpen />}
            title="No documents yet"
            text="Documents shared in this organization will appear here."
          />
        )
      )}

      <Pagination
        organizationId={org.id}
        query={query}
        total={documents.total}
      />
    </div>
  );
}

function DocumentRow({
  org,
  user,
  document,
  categories,
}: {
  org: Organization;
  user: User;
  document: DocumentItem;
  categories: string[];
}) {
  const mine = document.uploaded_by?.id === user.id;
  // UI hint only: the backend checks again (uploader, or documents:manage).
  const canModify =
    can(org, "documents:manage") || (mine && can(org, "documents:upload"));
  const downloadUrl = `/api/organizations/${org.id}/documents/${document.id}/download`;

  return (
    <li className="group flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors hover:bg-white/[0.025]">
      <FileTypeIcon type={document.file_type} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <Link
            href={`/organizations/${org.id}/documents/${document.id}`}
            className="truncate font-medium text-white underline-offset-4 hover:underline"
          >
            {document.title}
          </Link>
          {document.category && (
            <span className="rounded-full border border-white/10 px-2 py-px text-[11px] text-zinc-300">
              {document.category}
            </span>
          )}
          <StatusBadge document={document} />
        </p>
        <p className="truncate text-[12px] text-zinc-500">
          {document.original_filename} · {formatBytes(document.size_bytes)} ·{" "}
          {document.uploaded_by
            ? mine
              ? "you"
              : document.uploaded_by.full_name
            : "former member"}{" "}
          · <LocalTime iso={document.created_at} mode="date" />
        </p>
        {document.description && (
          <p className="mt-0.5 line-clamp-1 text-[13px] text-zinc-400">
            {document.description}
          </p>
        )}
        {document.status === "failed" && (
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <p className="text-[12px] text-rose-300">
              {processingErrorMessage(document.processing_error)}
            </p>
            {canModify && (
              <ActionButton
                action={processDocument.bind(null, org.id, document.id)}
                variant="ghost"
                pendingLabel="Queuing…"
                className="h-7 px-2 text-[12px]"
              >
                Try again
              </ActionButton>
            )}
          </div>
        )}
      </div>
      <a
        href={downloadUrl}
        aria-label={`Download ${document.title}`}
        className="grid size-8 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.05] hover:text-white"
      >
        <Download className="size-4" />
      </a>
      {canModify ? (
        <DocumentMenu
          organizationId={org.id}
          document={document}
          categories={categories}
          deleteAction={deleteDocument.bind(null, org.id, document.id)}
        />
      ) : (
        <span className="size-8" aria-hidden="true" />
      )}
    </li>
  );
}

function Pagination({
  organizationId,
  query,
  total,
}: {
  organizationId: string;
  query: DocumentQuery;
  total: number;
}) {
  const pages = Math.ceil(total / DOCUMENTS_PAGE_SIZE);
  const page = query.page ?? 1;
  if (pages <= 1) return null;

  const href = (target: number) => {
    const params = new URLSearchParams();
    for (const key of ["q", "category", "type", "sort"] as const)
      if (query[key]) params.set(key, query[key]);
    if (target > 1) params.set("page", String(target));
    return `/organizations/${organizationId}/documents${params.size ? `?${params}` : ""}`;
  };
  const link =
    "inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 px-3 text-sm";

  return (
    <nav aria-label="Pages" className="flex items-center justify-between">
      {page > 1 ? (
        <Link
          href={href(page - 1)}
          className={cn(link, "text-zinc-200 hover:bg-white/[0.05]")}
        >
          <ChevronLeft className="size-4" /> Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-zinc-500">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link
          href={href(page + 1)}
          className={cn(link, "text-zinc-200 hover:bg-white/[0.05]")}
        >
          Next <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

function EmptyState({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <section className="glass animate-in rounded-3xl px-6 py-14 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white/[0.04] text-zinc-400 ring-1 ring-white/10 [&_svg]:size-5">
        {icon}
      </span>
      <h2 className="mt-4 font-medium text-white">{title}</h2>
      <p className="mt-1 text-sm text-zinc-400">{text}</p>
    </section>
  );
}

function DocumentsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-28 animate-pulse rounded-3xl bg-white/[0.04]" />
      <div className="h-11 animate-pulse rounded-xl bg-white/[0.04]" />
      <div className="h-80 animate-pulse rounded-3xl bg-white/[0.04]" />
    </div>
  );
}
