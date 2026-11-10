"use client";

import { useSyncExternalStore } from "react";

function partOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * Greeting based on the VIEWER's local time. On the server (unknown timezone)
 * it renders a neutral "Welcome back", then the browser swaps in the right one.
 */
export function Greeting({ firstName }: { firstName: string }) {
  const greeting = useSyncExternalStore(
    () => () => {},
    partOfDay,
    () => "Welcome back",
  );
  return (
    <>
      {greeting}, <em className="text-aurora pr-1">{firstName}.</em>
    </>
  );
}
