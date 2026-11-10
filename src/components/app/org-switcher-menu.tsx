"use client";

import { Check, ChevronsUpDown, LayoutGrid, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { usePopover } from "@/components/ui/use-popover";
import { cn, delay } from "@/lib/cn";
import { ROLES, organizationIdFromPath } from "@/lib/organizations";
import type { Organization } from "@/lib/types";

import { OrgMonogram } from "./org-monogram";

/**
 * Organization switcher. The CURRENT organization is whatever is in the URL
 * (/organizations/<id>/...) — the same rule the backend uses — so a link,
 * a bookmark or two tabs on different organizations all just work.
 */
export function OrgSwitcherMenu({
  organizations,
}: {
  organizations: Organization[];
}) {
  const pathname = usePathname();
  const currentId = organizationIdFromPath(pathname);
  const current = organizations.find((o) => o.id === currentId);

  const { open, toggle, close, rootRef, triggerRef, panelId } = usePopover();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={
          current
            ? `Current organization: ${current.name}. Switch organization`
            : "Choose an organization"
        }
        onClick={toggle}
        className={cn(
          "group flex w-full items-center gap-3 rounded-2xl border px-2.5 py-2 text-left transition-colors",
          open
            ? "border-iris/40 bg-white/[0.06]"
            : "border-white/[0.07] bg-white/[0.025] hover:border-white/15 hover:bg-white/[0.05]",
        )}
      >
        {current ? (
          <OrgMonogram seed={current.id} name={current.name} size="sm" />
        ) : (
          <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-dashed border-white/20 text-zinc-400">
            <LayoutGrid className="size-4" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-white">
            {current?.name ??
              (organizations.length
                ? "Choose organization"
                : "No organization yet")}
          </span>
          <span className="block truncate text-xs text-zinc-500">
            {current
              ? ROLES[current.role].label
              : `${organizations.length} workspace${organizations.length === 1 ? "" : "s"}`}
          </span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-zinc-500 group-hover:text-zinc-300" />
      </button>

      {open && (
        <div
          id={panelId}
          className="animate-in bg-ink-soft/95 absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-white/10 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)] backdrop-blur-xl"
          style={delay(0)}
        >
          <p className="px-4 pt-3 pb-1.5 text-[11px] font-medium tracking-[0.18em] text-zinc-500 uppercase">
            Organizations
          </p>
          {organizations.length > 0 ? (
            <ul className="max-h-72 overflow-y-auto px-1.5 pb-1.5">
              {organizations.map((org) => {
                const selected = org.id === currentId;
                return (
                  <li key={org.id}>
                    <Link
                      href={`/organizations/${org.id}`}
                      onClick={close}
                      aria-current={selected ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition-colors",
                        selected
                          ? "bg-white/[0.07] text-white"
                          : "text-zinc-300 hover:bg-white/[0.05] hover:text-white",
                      )}
                    >
                      <OrgMonogram seed={org.id} name={org.name} size="xs" />
                      <span className="min-w-0 flex-1 truncate">
                        {org.name}
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        {ROLES[org.role].label}
                      </span>
                      {selected && (
                        <Check
                          className="text-iris-soft size-4"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 pb-3 text-[13px] text-zinc-500">
              You&apos;re not a member of any organization yet.
            </p>
          )}
          <div className="border-t border-white/[0.06] p-1.5">
            <Link
              href="/organizations/new"
              onClick={close}
              className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-zinc-200 transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <span className="bg-iris/15 text-iris-soft grid size-6 place-items-center rounded-md">
                <Plus className="size-3.5" />
              </span>
              New organization
            </Link>
            <Link
              href="/organizations"
              onClick={close}
              className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <span className="grid size-6 place-items-center rounded-md bg-white/[0.05]">
                <LayoutGrid className="size-3.5" />
              </span>
              All organizations
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
