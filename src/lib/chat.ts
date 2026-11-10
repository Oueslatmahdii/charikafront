/**
 * Client-side helpers for the assistant chat (no secrets, runs in the browser).
 */

import type { ChatMessage, Citation } from "./types";

/** Events streamed by the backend (Server-Sent Events, one JSON per event). */
export type ChatEvent =
  | { type: "user_message"; message: ChatMessage }
  | { type: "sources"; count: number }
  | { type: "token"; text: string }
  | { type: "done"; message: ChatMessage }
  | { type: "error"; code: string; message?: ChatMessage };

/**
 * Split a growing SSE text buffer into complete events. Returns the parsed
 * events and the unfinished remainder (to prepend to the next chunk).
 */
export function parseSse(buffer: string): {
  events: ChatEvent[];
  rest: string;
} {
  const blocks = buffer.split("\n\n");
  const rest = blocks.pop() ?? "";
  const events: ChatEvent[] = [];
  for (const block of blocks) {
    const data = block
      .split("\n")
      .filter((line) => line.startsWith("data: "))
      .map((line) => line.slice(6))
      .join("\n");
    if (data) events.push(JSON.parse(data) as ChatEvent);
  }
  return { events, rest };
}

/** "text [1] more [2]" → pieces, so citations can be rendered as links. */
export type Piece =
  { kind: "text"; text: string } | { kind: "cite"; number: number };

export function splitCitations(text: string): Piece[] {
  const pieces: Piece[] = [];
  let last = 0;
  for (const match of text.matchAll(/\[(\d{1,2})\]/g)) {
    if (match.index > last)
      pieces.push({ kind: "text", text: text.slice(last, match.index) });
    pieces.push({ kind: "cite", number: Number(match[1]) });
    last = match.index + match[0].length;
  }
  if (last < text.length) pieces.push({ kind: "text", text: text.slice(last) });
  return pieces;
}

/** Page/section anchor inside the document page (10 pages per view there). */
export const PAGES_PER_VIEW = 10;

export function citationHref(
  organizationId: string,
  citation: Citation,
): string {
  const view = Math.ceil(citation.page_number / PAGES_PER_VIEW);
  return `/organizations/${organizationId}/documents/${citation.document_id}${view > 1 ? `?view=${view}` : ""}#page-${citation.page_number}`;
}

export function citationLabel(citation: Citation): string {
  return `${citation.document_title} — ${citation.page_kind === "section" ? "section" : "page"} ${citation.page_number}`;
}
