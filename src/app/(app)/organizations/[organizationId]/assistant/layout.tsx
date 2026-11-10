import { Suspense } from "react";

import { getConversations } from "@/lib/dal";

import { ConversationList } from "./conversation-list";

/** Assistant: conversation list on the left (desktop), the chat on the right. */
export default function AssistantLayout({
  children,
  params,
}: LayoutProps<"/organizations/[organizationId]/assistant">) {
  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <Suspense
        fallback={
          <div className="hidden h-64 animate-pulse rounded-2xl bg-white/[0.03] lg:block" />
        }
      >
        <Conversations params={params} />
      </Suspense>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function Conversations({
  params,
}: {
  params: LayoutProps<"/organizations/[organizationId]/assistant">["params"];
}) {
  const { organizationId } = await params;
  const conversations = await getConversations(organizationId);
  return (
    <ConversationList
      organizationId={organizationId}
      conversations={conversations}
    />
  );
}
