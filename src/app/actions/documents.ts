"use server";

/**
 * Document Server Actions (edit, delete). Uploads don't use a Server Action:
 * they go through /api/organizations/<id>/documents (streamed, with progress).
 *
 * The backend decides who may edit/delete (uploader, or owner/admin).
 */

import { refresh } from "next/cache";

import { errorState, orgPath, text } from "@/lib/action-helpers";
import { api } from "@/lib/api";
import { requireAccessToken } from "@/lib/dal";
import type { FormState } from "@/lib/types";

function documentPath(organizationId: string, documentId: string): string {
  return orgPath(
    organizationId,
    `/documents/${encodeURIComponent(documentId)}`,
  );
}

export async function updateDocument(
  organizationId: string,
  documentId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = await requireAccessToken();
  const title = text(formData, "title").trim();
  const category = text(formData, "category").trim();
  const description = text(formData, "description").trim();
  const values = { title, category, description };

  if (!title)
    return {
      status: "error",
      fieldErrors: { title: "Give the document a title." },
      values,
    };
  if (title.length > 200)
    return {
      status: "error",
      fieldErrors: { title: "Use at most 200 characters." },
      values,
    };
  if (category.length > 50)
    return {
      status: "error",
      fieldErrors: { category: "Use at most 50 characters." },
      values,
    };
  if (description.length > 2000)
    return {
      status: "error",
      fieldErrors: { description: "Use at most 2000 characters." },
      values,
    };

  try {
    await api(documentPath(organizationId, documentId), {
      method: "PATCH",
      token,
      // Empty category/description → null: clears it.
      body: {
        title,
        category: category || null,
        description: description || null,
      },
    });
  } catch (error) {
    return errorState(error, values);
  }
  refresh();
  return { status: "success", message: "Saved.", values };
}

/** "Try again": queue the document for processing (uploader, owner, admin). */
export async function processDocument(
  organizationId: string,
  documentId: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(`${documentPath(organizationId, documentId)}/process`, {
      method: "POST",
      token,
    });
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { status: "success", message: "Queued for processing." };
}

export async function deleteDocument(
  organizationId: string,
  documentId: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(documentPath(organizationId, documentId), {
      method: "DELETE",
      token,
    });
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { status: "success", message: "Document deleted." };
}
