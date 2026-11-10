"use server";

/**
 * Conversation Server Actions. Conversations are private: the backend only
 * lets their creator read, rename or delete them (others get 404).
 * Sending a message is NOT an action: it streams through an /api route.
 */

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { errorState, orgPath, text } from "@/lib/action-helpers";
import { api } from "@/lib/api";
import { requireAccessToken } from "@/lib/dal";
import type { Conversation, FormState } from "@/lib/types";

function conversationPath(organizationId: string, conversationId?: string) {
  return orgPath(
    organizationId,
    `/conversations${conversationId ? `/${encodeURIComponent(conversationId)}` : ""}`,
  );
}

/** New conversation; returns its id (the client then sends the first question). */
export async function createConversation(
  organizationId: string,
): Promise<{ id?: string; error?: string }> {
  const token = await requireAccessToken();
  try {
    const conversation = await api<Conversation>(
      conversationPath(organizationId),
      {
        method: "POST",
        token,
        body: {},
      },
    );
    return { id: conversation.id };
  } catch (error) {
    return { error: errorState(error).message };
  }
}

export async function renameConversation(
  organizationId: string,
  conversationId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = await requireAccessToken();
  const title = text(formData, "title").trim();
  if (!title || title.length > 120)
    return {
      status: "error",
      fieldErrors: { title: "Use 1–120 characters." },
      values: { title },
    };
  try {
    await api(conversationPath(organizationId, conversationId), {
      method: "PATCH",
      token,
      body: { title },
    });
  } catch (error) {
    return errorState(error, { title });
  }
  refresh();
  return { status: "success", message: "Renamed." };
}

export async function deleteConversation(
  organizationId: string,
  conversationId: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(conversationPath(organizationId, conversationId), {
      method: "DELETE",
      token,
    });
  } catch (error) {
    return errorState(error);
  }
  refresh();
  redirect(`/organizations/${organizationId}/assistant`);
}
