"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * While some documents are queued/processing, re-render the page every few
 * seconds so statuses update live (Queued → Processing → Ready). Stops by
 * itself once nothing is pending — no polling on an idle page.
 *
 * Simple polling on purpose: processing takes seconds, a refresh is one cheap
 * server render. (Pushing events with WebSockets/SSE would be overkill here.)
 */
export function ProcessingWatcher({
  active,
  intervalMs = 2500,
}: {
  active: boolean;
  intervalMs?: number;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      // Don't refresh a tab nobody is looking at.
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [active, intervalMs, router]);

  return null;
}
