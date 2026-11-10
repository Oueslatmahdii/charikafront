"use client";

import {
  ArrowUp,
  BookOpenText,
  CircleAlert,
  Sparkles,
  Square,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { createConversation } from "@/app/actions/conversations";
import { Spinner } from "@/components/ui/button";
import {
  citationHref,
  citationLabel,
  parseSse,
  splitCitations,
  type ChatEvent,
} from "@/lib/chat";
import { cn } from "@/lib/cn";
import { messageForCode } from "@/lib/errors";
import type { ChatMessage, Citation } from "@/lib/types";

const SUGGESTIONS = [
  "Quel est le délai de paiement prévu dans nos contrats ?",
  "How many days of paid holidays do employees get?",
  "Résume les obligations principales du dernier contrat.",
];

type Pending = {
  question: string;
  answer: string;
  phase: "searching" | "writing";
};

/**
 * The chat. Sends the question to our /api route, which streams the
 * backend's Server-Sent Events; the answer appears word by word.
 * Works for a brand-new chat (creates the conversation on the first question).
 */
export function ChatView({
  organizationId,
  conversationId: initialId,
  initialMessages,
  hasDocuments,
}: {
  organizationId: string;
  conversationId: string | null;
  initialMessages: ChatMessage[];
  hasDocuments: boolean;
}) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState(initialId);
  const [messages, setMessages] = useState(initialMessages);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  // Unique per instance: Next.js keeps recently visited pages mounted but
  // hidden (React Activity), so a fixed id would exist twice in the page.
  const questionId = useId();

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending?.answer]);

  async function send(question: string) {
    question = question.trim();
    if (!question || pending) return;
    setError(null);
    setInput("");
    setPending({ question, answer: "", phase: "searching" });

    let id = conversationId;
    if (!id) {
      const created = await createConversation(organizationId);
      if (!created.id) {
        setPending(null);
        setError(created.error ?? messageForCode("internal_error"));
        return;
      }
      id = created.id;
      setConversationId(id);
      // Update the address bar without leaving this screen (keeps the stream alive).
      window.history.replaceState(
        null,
        "",
        `/organizations/${organizationId}/assistant/${id}`,
      );
    }

    const controller = new AbortController();
    abort.current = controller;
    try {
      const response = await fetch(
        `/api/organizations/${organizationId}/conversations/${id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: question }),
          signal: controller.signal,
        },
      );
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as {
          error?: { code: string; message?: string };
        } | null;
        throw new Error(
          messageForCode(
            body?.error?.code ?? "internal_error",
            body?.error?.message,
          ),
        );
      }
      const reader = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const parsed = parseSse(buffer + value);
        buffer = parsed.rest;
        for (const event of parsed.events) handle(event, question);
      }
    } catch (caught) {
      if ((caught as Error).name !== "AbortError")
        setError((caught as Error).message);
    } finally {
      abort.current = null;
      setPending(null);
      router.refresh(); // conversation list (new title / order)
    }
  }

  function handle(event: ChatEvent, question: string) {
    switch (event.type) {
      case "user_message":
        setMessages((all) => [...all, event.message]);
        break;
      case "sources":
        setPending({ question, answer: "", phase: "writing" });
        break;
      case "token":
        setPending((p) =>
          p ? { ...p, phase: "writing", answer: p.answer + event.text } : p,
        );
        break;
      case "done":
        setMessages((all) => [...all, event.message]);
        break;
      case "error":
        if (event.message) setMessages((all) => [...all, event.message!]);
        setError(messageForCode(event.code));
        break;
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(input);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(input);
    }
  }

  const empty = messages.length === 0 && !pending;

  return (
    <div className="flex min-h-[calc(100dvh-22rem)] flex-col">
      <div className="flex-1 space-y-6 pb-6" aria-live="polite">
        {empty && (
          <div className="animate-in py-10 text-center">
            <span className="text-iris-soft ring-iris/30 bg-iris/10 mx-auto grid size-14 place-items-center rounded-2xl ring-1">
              <Sparkles className="size-6" />
            </span>
            <h2 className="font-display mt-5 text-3xl text-white">
              Ask your documents
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
              Answers come only from this organization&apos;s documents, with
              the page they come from. French, English and Arabic.
            </p>
            {!hasDocuments && (
              <p className="text-amber mx-auto mt-4 max-w-md text-sm">
                No processed documents yet —{" "}
                <Link
                  href={`/organizations/${organizationId}/documents`}
                  className="underline"
                >
                  upload some first
                </Link>
                .
              </p>
            )}
            <div className="mx-auto mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="hover:border-iris/40 rounded-full border border-white/10 px-3 py-1.5 text-[13px] text-zinc-300 transition-colors hover:text-white"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            organizationId={organizationId}
            message={message}
          />
        ))}

        {pending && (
          <>
            <div className="flex gap-3">
              <AssistantAvatar />
              <div className="glass min-w-0 flex-1 rounded-2xl rounded-tl-md px-4 py-3">
                {pending.answer ? (
                  <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-zinc-100">
                    {pending.answer}
                    <span className="bg-iris-soft ml-0.5 inline-block h-4 w-1.5 animate-pulse align-middle" />
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-zinc-400">
                    <Spinner className="size-3.5" />
                    {pending.phase === "searching"
                      ? "Searching your documents…"
                      : "Writing the answer…"}
                  </p>
                )}
              </div>
            </div>
          </>
        )}

        {error && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-4 py-3 text-sm text-rose-100"
          >
            <CircleAlert className="size-4 shrink-0 text-rose-300" />
            {error}
          </p>
        )}
        <div ref={bottom} />
      </div>

      <form
        onSubmit={onSubmit}
        className="glass sticky bottom-4 flex items-end gap-2 rounded-2xl p-2"
      >
        <label htmlFor={questionId} className="sr-only">
          Your question
        </label>
        <textarea
          id={questionId}
          rows={1}
          value={input}
          maxLength={2000}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask a question about your documents…"
          className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] text-white outline-none placeholder:text-zinc-500"
        />
        {pending ? (
          <button
            type="button"
            onClick={() => abort.current?.abort()}
            aria-label="Stop generating"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 text-zinc-200 hover:bg-white/[0.06]"
          >
            <Square className="size-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-[linear-gradient(110deg,#c9c1ff_0%,#e98bf5_50%,#8ff3e1_100%)] text-[#0b0717] transition-opacity disabled:opacity-40"
          >
            <ArrowUp className="size-4" />
          </button>
        )}
      </form>
    </div>
  );
}

function AssistantAvatar() {
  return (
    <span className="text-iris-soft ring-iris/30 bg-iris/10 grid size-8 shrink-0 place-items-center rounded-xl ring-1">
      <Sparkles className="size-4" />
    </span>
  );
}

function MessageBubble({
  organizationId,
  message,
}: {
  organizationId: string;
  message: ChatMessage;
}) {
  if (message.role === "user")
    return (
      <div className="flex justify-end">
        <p className="bg-iris/15 ring-iris/20 max-w-[85%] rounded-2xl rounded-tr-md px-4 py-2.5 text-[15px] whitespace-pre-wrap text-white ring-1">
          {message.content}
        </p>
      </div>
    );

  const byNumber = new Map(message.citations.map((c) => [c.number, c]));
  return (
    <div className="flex gap-3">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 space-y-2">
        <div
          className={cn(
            "glass rounded-2xl rounded-tl-md px-4 py-3",
            message.found === false && "border border-white/10 bg-white/[0.02]",
          )}
        >
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-zinc-100">
            {splitCitations(message.content).map((piece, index) =>
              piece.kind === "text" ? (
                <span key={index}>{piece.text}</span>
              ) : byNumber.has(piece.number) ? (
                <CitationLink
                  key={index}
                  organizationId={organizationId}
                  citation={byNumber.get(piece.number)!}
                />
              ) : null,
            )}
          </p>
          {message.status === "interrupted" && (
            <p className="mt-2 text-[12px] text-zinc-500">
              Stopped before the end.
            </p>
          )}
          {message.status === "error" && (
            <p className="mt-2 text-[12px] text-rose-300">
              {messageForCode(message.error_code ?? "internal_error")}
            </p>
          )}
          {message.found && message.grounded === false && (
            <p className="text-amber mt-2 text-[12px]">
              This answer doesn&apos;t cite a source — check it in your
              documents.
            </p>
          )}
        </div>
        {message.citations.length > 0 && (
          <ul aria-label="Sources" className="flex flex-wrap gap-2">
            {message.citations.map((citation) => (
              <li key={citation.number}>
                <Link
                  href={citationHref(organizationId, citation)}
                  title={citation.snippet}
                  className="hover:border-iris/40 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1 text-[12px] text-zinc-300 transition-colors hover:text-white"
                >
                  <BookOpenText className="text-iris-soft size-3.5" />
                  <span className="text-iris-soft font-medium">
                    [{citation.number}]
                  </span>
                  {citationLabel(citation)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function CitationLink({
  organizationId,
  citation,
}: {
  organizationId: string;
  citation: Citation;
}) {
  return (
    <Link
      href={citationHref(organizationId, citation)}
      title={citationLabel(citation)}
      aria-label={`Source ${citation.number}: ${citationLabel(citation)}`}
      className="bg-iris/20 text-iris-soft hover:bg-iris/35 mx-0.5 inline-grid h-5 min-w-5 place-items-center rounded-md px-1 align-text-top text-[11px] font-semibold"
    >
      {citation.number}
    </Link>
  );
}
