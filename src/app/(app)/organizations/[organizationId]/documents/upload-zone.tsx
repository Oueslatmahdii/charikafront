"use client";

import { CheckCircle2, CircleAlert, CloudUpload, Tag, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
} from "react";

import { cn } from "@/lib/cn";
import { ACCEPT, MAX_UPLOAD_MB, checkFile, formatBytes } from "@/lib/documents";
import { messageForCode } from "@/lib/errors";

import { FileTypeIcon } from "./file-type-icon";

type Item = {
  key: string;
  file: File;
  progress: number; // 0..1
  status: "queued" | "uploading" | "done" | "error";
  message?: string;
};

/**
 * Drag & drop (or pick) several files; each uploads with its own progress
 * bar. Uses XMLHttpRequest — fetch() can't report UPLOAD progress — to our
 * /api route, which streams the file to the backend.
 */
export function UploadZone({
  organizationId,
  categories,
  large,
}: {
  organizationId: string;
  categories: string[];
  /** Big welcoming version when the library is still empty. */
  large: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [category, setCategory] = useState("");
  const [dragging, setDragging] = useState(false);
  const busy = useRef(false);
  const queue = useRef<Array<{ item: Item; category: string }>>([]);
  const listId = useId();
  // false in the server HTML, true once React runs in the browser: until
  // then a picked file would have no listener and be silently lost.
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const update = (key: string, patch: Partial<Item>) =>
    setItems((all) => all.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  function uploadOne(item: Item, categoryValue: string): Promise<boolean> {
    return new Promise((resolve) => {
      const form = new FormData();
      form.append("file", item.file);
      if (categoryValue) form.append("category", categoryValue);

      const xhr = new XMLHttpRequest();
      xhr.open(
        "POST",
        `/api/organizations/${encodeURIComponent(organizationId)}/documents`,
      );
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable)
          update(item.key, { progress: event.loaded / event.total });
      };
      xhr.onload = () => {
        if (xhr.status === 201) {
          update(item.key, { status: "done", progress: 1 });
          return resolve(true);
        }
        let message = messageForCode("internal_error");
        try {
          const body = JSON.parse(xhr.responseText) as {
            error?: { code: string; message: string };
          };
          if (body.error)
            message = messageForCode(body.error.code, body.error.message);
        } catch {
          /* keep the generic message */
        }
        update(item.key, { status: "error", message });
        resolve(false);
      };
      xhr.onerror = () => {
        update(item.key, {
          status: "error",
          message: messageForCode("backend_unavailable"),
        });
        resolve(false);
      };
      update(item.key, { status: "uploading", progress: 0 });
      xhr.send(form);
    });
  }

  /** Upload queued files one at a time (files added meanwhile join the queue). */
  async function pump() {
    if (busy.current) return;
    busy.current = true;
    let anySuccess = false;
    while (queue.current.length) {
      const { item, category: itemCategory } = queue.current.shift()!;
      anySuccess = (await uploadOne(item, itemCategory)) || anySuccess;
    }
    busy.current = false;
    if (anySuccess) router.refresh(); // show the new documents in the list
  }

  function addFiles(files: FileList | File[]) {
    const added: Item[] = Array.from(files).map((file) => {
      const problem = checkFile(file);
      return {
        key: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        progress: 0,
        status: problem ? "error" : "queued",
        message: problem,
      };
    });
    setItems((all) => [...added, ...all]);
    for (const item of added)
      if (item.status === "queued")
        queue.current.push({ item, category: category.trim() });
    void pump();
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
  }

  const finished = items.filter(
    (i) => i.status === "done" || i.status === "error",
  );

  return (
    <section aria-label="Upload documents" className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "group relative overflow-hidden rounded-3xl border border-dashed transition-all duration-300",
          large ? "px-6 py-14" : "px-5 py-6",
          dragging
            ? "border-iris/70 bg-iris/[0.08] scale-[1.01]"
            : "border-white/12 bg-white/[0.02] hover:border-white/25",
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            "bg-iris/20 absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full blur-3xl transition-opacity",
            dragging ? "opacity-100" : "opacity-40",
          )}
        />
        <div
          className={cn(
            "relative flex items-center gap-5",
            large
              ? "flex-col text-center"
              : "flex-col text-center sm:flex-row sm:text-left",
          )}
        >
          <span
            className={cn(
              "text-iris-soft ring-iris/30 bg-iris/10 grid shrink-0 place-items-center rounded-2xl ring-1 transition-transform duration-300 group-hover:-translate-y-0.5",
              large ? "size-16" : "size-12",
            )}
          >
            <CloudUpload className={large ? "size-7" : "size-5"} />
          </span>
          <div className="flex-1">
            <p
              className={cn(
                "font-medium text-white",
                large && "font-display text-3xl font-normal",
              )}
            >
              {large ? "Build your company's library" : "Drop files to upload"}
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              {large && "Drag documents here or browse. "}PDF, Word, text or
              Markdown · up to {MAX_UPLOAD_MB} MB each
            </p>
          </div>
          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <label className="relative">
              <span className="sr-only">
                Category for the next uploads (optional)
              </span>
              <Tag className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                list={listId}
                maxLength={50}
                placeholder="Category (optional)"
                className="focus:border-iris/60 h-10 w-48 rounded-xl border border-white/10 bg-white/[0.03] pr-3 pl-8 text-sm text-white outline-none placeholder:text-zinc-500"
              />
              <datalist id={listId}>
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={!ready}
              className="h-10 rounded-xl bg-[linear-gradient(110deg,#c9c1ff_0%,#e98bf5_50%,#8ff3e1_100%)] px-4 text-sm font-medium text-[#0b0717] shadow-[0_8px_30px_-8px_rgb(185_176_255/0.6)] transition-transform hover:-translate-y-px disabled:opacity-60"
            >
              Browse files
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            disabled={!ready}
            multiple
            accept={ACCEPT}
            aria-label="Choose files to upload"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) addFiles(e.target.files);
              e.target.value = ""; // allow picking the same file again
            }}
          />
        </div>
      </div>

      {items.length > 0 && (
        <div className="glass rounded-2xl p-2">
          <ul aria-label="Uploads" className="divide-y divide-white/[0.05]">
            {items.map((item) => (
              <UploadRow key={item.key} item={item} />
            ))}
          </ul>
          {finished.length > 0 && finished.length === items.length && (
            <div className="flex justify-end px-2 pt-1">
              <button
                type="button"
                onClick={() => setItems([])}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] text-zinc-400 hover:bg-white/[0.05] hover:text-white"
              >
                <X className="size-3" /> Clear list
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function UploadRow({ item }: { item: Item }) {
  return (
    <li className="flex items-center gap-3 px-2 py-2.5">
      <FileTypeIcon filename={item.file.name} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-sm text-white">{item.file.name}</p>
          <span className="shrink-0 text-[12px] text-zinc-500 tabular-nums">
            {item.status === "uploading"
              ? `${Math.round(item.progress * 100)}%`
              : formatBytes(item.file.size)}
          </span>
        </div>
        {item.status === "error" ? (
          <p role="alert" className="text-[12px] text-rose-300">
            {item.message}
          </p>
        ) : (
          <div
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.06]"
            role="progressbar"
            aria-label={`Upload of ${item.file.name}`}
            aria-valuenow={Math.round(item.progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-200",
                item.status === "done"
                  ? "bg-mint"
                  : "from-iris-soft via-orchid to-mint bg-gradient-to-r",
              )}
              style={{
                width: `${Math.max(item.progress, item.status === "queued" ? 0 : 0.02) * 100}%`,
              }}
            />
          </div>
        )}
      </div>
      <span className="w-5 shrink-0">
        {item.status === "done" && (
          <CheckCircle2 className="text-mint size-4" aria-label="Uploaded" />
        )}
        {item.status === "error" && (
          <CircleAlert className="size-4 text-rose-300" aria-label="Failed" />
        )}
      </span>
    </li>
  );
}
