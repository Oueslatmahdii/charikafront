"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/app/actions/notifications";
import { usePopover } from "@/components/ui/use-popover";
import { cn, delay } from "@/lib/cn";
import type { AppNotification } from "@/lib/types";

import { LocalTime } from "./local-time";

type Feed = { items: AppNotification[]; unread: number };

/** The bell: unread badge, latest notifications, refreshes every minute. */
export function NotificationBell({
  align = "left",
}: {
  align?: "left" | "right";
}) {
  const { open, toggle, close, rootRef, triggerRef, panelId } = usePopover();
  const [feed, setFeed] = useState<Feed>({ items: [], unread: 0 });

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      if (response.ok) setFeed((await response.json()) as Feed);
    } catch {
      /* offline: keep the last known state */
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  async function readAll() {
    setFeed((f) => ({
      unread: 0,
      items: f.items.map((n) => ({
        ...n,
        read_at: n.read_at ?? new Date().toISOString(),
      })),
    }));
    await markAllNotificationsRead();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          toggle();
          void load();
        }}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={
          feed.unread
            ? `Notifications (${feed.unread} unread)`
            : "Notifications"
        }
        className="relative grid size-9 place-items-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
      >
        <Bell className="size-[18px]" />
        {feed.unread > 0 && (
          <span className="bg-orchid absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-semibold text-[#120b24]">
            {feed.unread > 9 ? "9+" : feed.unread}
          </span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          className={cn(
            "animate-in bg-ink-soft/95 absolute top-full z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-white/10 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)] backdrop-blur-xl",
            align === "left" ? "left-0" : "right-0",
          )}
          style={delay(0)}
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
            <p className="text-sm font-medium text-white">Notifications</p>
            {feed.unread > 0 && (
              <button
                type="button"
                onClick={() => void readAll()}
                className="inline-flex items-center gap-1 text-[12px] text-zinc-400 hover:text-white"
              >
                <CheckCheck className="size-3.5" /> Mark all as read
              </button>
            )}
          </div>
          {feed.items.length === 0 ? (
            <p className="px-4 py-6 text-center text-[13px] text-zinc-500">
              Nothing new.
            </p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {feed.items.map((item) => {
                const content = (
                  <>
                    <span className="flex items-start gap-2">
                      {!item.read_at && (
                        <span
                          className="bg-orchid mt-1.5 size-1.5 shrink-0 rounded-full"
                          aria-label="Unread"
                        />
                      )}
                      <span
                        className={cn(
                          "text-[13px]",
                          item.read_at
                            ? "text-zinc-400"
                            : "font-medium text-white",
                        )}
                      >
                        {item.title}
                      </span>
                    </span>
                    {item.body && (
                      <span className="mt-0.5 block text-[12px] text-zinc-500">
                        {item.body}
                      </span>
                    )}
                    <span className="mt-1 block text-[11px] text-zinc-600">
                      <LocalTime iso={item.created_at} mode="relative" />
                    </span>
                  </>
                );
                const onClick = () => {
                  close();
                  if (!item.read_at) {
                    setFeed((f) => ({
                      unread: Math.max(0, f.unread - 1),
                      items: f.items.map((n) =>
                        n.id === item.id
                          ? { ...n, read_at: new Date().toISOString() }
                          : n,
                      ),
                    }));
                    void markNotificationRead(item.id);
                  }
                };
                return (
                  <li
                    key={item.id}
                    className="border-b border-white/[0.04] last:border-0"
                  >
                    {item.link ? (
                      <Link
                        href={item.link}
                        onClick={onClick}
                        className="block px-4 py-3 hover:bg-white/[0.04]"
                      >
                        {content}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={onClick}
                        className="block w-full px-4 py-3 text-left hover:bg-white/[0.04]"
                      >
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
