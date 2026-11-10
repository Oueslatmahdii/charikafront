"use client";

import { useSyncExternalStore } from "react";

/**
 * Formats a date in English, in the VIEWER's timezone.
 *
 * The server doesn't know the viewer's timezone, so it renders a neutral
 * version (UTC). After hydration React re-renders with the browser's
 * timezone. useSyncExternalStore makes that switch explicit and avoids a
 * hydration mismatch ("the server said X, the browser says Y").
 */
const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

export function LocalTime({
  iso,
  mode = "datetime",
}: {
  iso: string;
  mode?: "date" | "datetime" | "relative";
}) {
  const isClient = useSyncExternalStore(subscribe, onClient, onServer);
  const date = new Date(iso);
  const timeZone = isClient ? undefined : "UTC";

  let text: string;
  if (mode === "relative" && isClient) {
    text = relative(date);
  } else {
    text = new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      ...(mode !== "date" && { timeStyle: "short" }),
      timeZone,
    }).format(date);
  }
  return (
    <time
      dateTime={iso}
      title={isClient ? date.toLocaleString("en-GB") : undefined}
    >
      {text}
    </time>
  );
}

function relative(date: Date): string {
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size)
      return format.format(Math.round(seconds / size), unit);
  }
  return "just now";
}
