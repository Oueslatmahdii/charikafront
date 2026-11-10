"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { cn } from "@/lib/cn";
import { FILE_TYPES } from "@/lib/documents";
import type { CategoryCount } from "@/lib/types";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "title", label: "Title A–Z" },
  { value: "largest", label: "Largest" },
];

/**
 * Search + filters live in the URL (?q=&category=&type=&sort=): the server
 * renders the matching page, and filtered views can be bookmarked/shared.
 */
export function DocumentFilters({
  categories,
}: {
  categories: CategoryCount[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const current = {
    category: params.get("category") ?? "",
    type: params.get("type") ?? "",
    sort: params.get("sort") ?? "newest",
  };

  function navigate(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value && !(key === "sort" && value === "newest"))
        next.set(key, value);
      else next.delete(key);
    }
    next.delete("page"); // new filters → back to page 1
    next.delete("error");
    startTransition(() => {
      router.replace(next.size ? `${pathname}?${next}` : pathname, {
        scroll: false,
      });
    });
  }

  // Search as you type, but wait for a short pause (fewer requests).
  function onSearch(value: string) {
    setQ(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate({ q: value.trim() }), 300);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  const chip = (active: boolean) =>
    cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] transition-colors",
      active
        ? "border-iris/50 bg-iris/15 text-white"
        : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white",
    );

  return (
    <div
      className={cn("space-y-3 transition-opacity", pending && "opacity-70")}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search documents</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={q}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search titles, file names, descriptions…"
            className="focus:border-iris/60 h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] pr-9 pl-10 text-sm text-white outline-none placeholder:text-zinc-500"
          />
          {q && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onSearch("")}
              className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-zinc-500 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          )}
        </label>
        <div className="flex gap-2">
          <select
            aria-label="File type"
            value={current.type}
            onChange={(e) => navigate({ type: e.target.value })}
            className="bg-ink-soft focus:border-iris/60 h-11 rounded-xl border border-white/10 px-3 text-sm text-zinc-200 outline-none"
          >
            <option value="">All types</option>
            {Object.entries(FILE_TYPES).map(([value, info]) => (
              <option key={value} value={value}>
                {info.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort"
            value={current.sort}
            onChange={(e) => navigate({ sort: e.target.value })}
            className="bg-ink-soft focus:border-iris/60 h-11 rounded-xl border border-white/10 px-3 text-sm text-zinc-200 outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {categories.length > 0 && (
        <div
          role="group"
          aria-label="Categories"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            aria-pressed={!current.category}
            onClick={() => navigate({ category: "" })}
            className={chip(!current.category)}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.name}
              type="button"
              aria-pressed={current.category === c.name}
              onClick={() =>
                navigate({
                  category: current.category === c.name ? "" : c.name,
                })
              }
              className={chip(current.category === c.name)}
            >
              {c.name}
              <span className="text-[11px] text-zinc-500 tabular-nums">
                {c.count}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
