import type { Metadata } from "next";
import { Suspense } from "react";

import { getConversation, getOrganization } from "@/lib/dal";

import { ChatView } from "../chat-view";
import { ConversationHeader } from "./conversation-header";

export const metadata: Metadata = { title: "Conversation" };

type Props =
  PageProps<"/organizations/[organizationId]/assistant/[conversationId]">;

export default function ConversationPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04]" />
      }
    >
      <Conversation params={params} />
    </Suspense>
  );
}

async function Conversation({ params }: Pick<Props, "params">) {
  const { organizationId, conversationId } = await params;
  const org = await getOrganization(organizationId);
  const conversation = await getConversation(org.id, conversationId);
  return (
    <div className="space-y-4">
      <ConversationHeader organizationId={org.id} conversation={conversation} />
      <ChatView
        key={conversation.id}
        organizationId={org.id}
        conversationId={conversation.id}
        initialMessages={conversation.messages}
        hasDocuments
      />
    </div>
  );
}
