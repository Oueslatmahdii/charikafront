import type { Metadata } from "next";
import { Suspense } from "react";

import { getDocuments, getOrganization } from "@/lib/dal";

import { ChatView } from "./chat-view";

export const metadata: Metadata = { title: "Assistant" };

/** A new conversation: it is created when the first question is sent. */
export default function NewChatPage({
  params,
}: PageProps<"/organizations/[organizationId]/assistant">) {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04]" />
      }
    >
      <NewChat params={params} />
    </Suspense>
  );
}

async function NewChat({
  params,
}: {
  params: PageProps<"/organizations/[organizationId]/assistant">["params"];
}) {
  const { organizationId } = await params;
  const org = await getOrganization(organizationId);
  const ready = await getDocuments(org.id, { page: 1, status: "ready" });
  return (
    <ChatView
      key="new"
      organizationId={org.id}
      conversationId={null}
      initialMessages={[]}
      hasDocuments={ready.total > 0}
    />
  );
}
