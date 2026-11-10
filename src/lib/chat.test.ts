import { describe, expect, it } from "vitest";

import { citationHref, citationLabel, parseSse, splitCitations } from "./chat";
import type { Citation } from "./types";

describe("parseSse", () => {
  it("parses complete events and keeps the unfinished rest", () => {
    const buffer =
      'event: message\ndata: {"type":"token","text":"Le "}\n\n' +
      'event: message\ndata: {"type":"token","text":"délai"}\n\nevent: mess';

    const { events, rest } = parseSse(buffer);

    expect(events).toEqual([
      { type: "token", text: "Le " },
      { type: "token", text: "délai" },
    ]);
    expect(rest).toBe("event: mess");
  });

  it("works when an event arrives in two pieces", () => {
    const first = parseSse('data: {"type":"sour');
    const second = parseSse(first.rest + 'ces","count":3}\n\n');

    expect(first.events).toEqual([]);
    expect(second.events).toEqual([{ type: "sources", count: 3 }]);
  });
});

describe("citations", () => {
  const citation: Citation = {
    number: 2,
    document_id: "doc-1",
    document_title: "Contrat Nova",
    page_number: 14,
    page_kind: "page",
    snippet: "…",
  };

  it("splits answer text around [n] markers", () => {
    expect(splitCitations("30 jours [2]. Préavis [1][2]")).toEqual([
      { kind: "text", text: "30 jours " },
      { kind: "cite", number: 2 },
      { kind: "text", text: ". Préavis " },
      { kind: "cite", number: 1 },
      { kind: "cite", number: 2 },
    ]);
  });

  it("links to the right page view and anchor", () => {
    expect(citationHref("org-1", citation)).toBe(
      "/organizations/org-1/documents/doc-1?view=2#page-14",
    );
    expect(citationHref("org-1", { ...citation, page_number: 3 })).toBe(
      "/organizations/org-1/documents/doc-1#page-3",
    );
    expect(citationLabel({ ...citation, page_kind: "section" })).toBe(
      "Contrat Nova — section 14",
    );
  });
});
