"use client";

import { MessageSquare, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import type { Conversation } from "@/lib/types";

/** My conversations (private), most recent first. */
export function ConversationList({
  organizationId,
  conversations,
}: {
  organizationId: string;
  conversations: Conversation[];
}) {
  const pathname = usePathname();
  const base = `/organizations/${organizationId}/assistant`;

  return (
    <nav
      aria-label="Conversations"
      className="space-y-2 lg:sticky lg:top-6 lg:self-start"
    >
      <Link
        href={base}
        className="hover:border-iris/40 flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-zinc-200 transition-colors hover:text-white"
      >
        <Plus className="size-4" /> New conversation
      </Link>
      {conversations.length > 0 && (
        <ul className="flex gap-1 overflow-x-auto lg:block lg:max-h-[60vh] lg:space-y-0.5 lg:overflow-y-auto">
          {conversations.map((conversation) => {
            const href = `${base}/${conversation.id}`;
            const active = pathname === href;
            return (
              <li key={conversation.id} className="shrink-0">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] transition-colors",
                    active
                      ? "bg-white/[0.07] text-white"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100",
                  )}
                >
                  <MessageSquare className="size-3.5 shrink-0" />
                  <span className="max-w-48 truncate lg:max-w-none">
                    {conversation.title}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
