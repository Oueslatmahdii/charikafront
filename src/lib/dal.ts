import "server-only";

/**
 * Data Access Layer: the ONE place that answers "who is the current user?"
 * and "which organizations can they see?".
 *
 * proxy.ts only does a quick, optimistic cookie check to redirect early.
 * The real check is here: the backend verifies the token on every call.
 */

import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { ApiError, api } from "./api";
import { getAccessToken } from "./session";
import type {
  AuditLogItem,
  BillingOverview,
  CategoryCount,
  CheckoutSession,
  Conversation,
  ConversationDetail,
  DocumentItem,
  DocumentPageText,
  Invitation,
  InvitationPreview,
  Member,
  MyInvitation,
  Organization,
  Page,
  User,
} from "./types";

/** Clears the cookies, then sends the user to /login. */
export const SESSION_EXPIRED_PATH = "/auth/session-expired";

/** GET with the user's token; a rejected token ends the local session. */
async function authedGet<T>(path: string): Promise<T> {
  const token = await getAccessToken();
  if (!token) redirect(SESSION_EXPIRED_PATH);

  try {
    return await api<T>(path, { token });
  } catch (error) {
    // Token rejected (expired, account suspended...): end the local session.
    if (error instanceof ApiError && error.status === 401)
      redirect(SESSION_EXPIRED_PATH);
    throw error;
  }
}

/**
 * The signed-in user, or a redirect to the login page.
 * `cache` = at most one backend call per request, however many components ask.
 */
export const getCurrentUser = cache((): Promise<User> =>
  authedGet<User>("/users/me"),
);

/** Organizations the user is an active member of (sidebar switcher, list page). */
export const getMyOrganizations = cache(
  async (): Promise<Organization[]> =>
    (await authedGet<Page<Organization>>("/organizations?limit=100")).items,
);

/**
 * One organization, or the 404 page. The backend answers 404 both when it
 * doesn't exist and when the user isn't a member — we can't (and shouldn't)
 * tell the difference.
 */
export const getOrganization = cache(
  async (id: string): Promise<Organization> => {
    try {
      return await authedGet<Organization>(
        `/organizations/${encodeURIComponent(id)}`,
      );
    } catch (error) {
      // 422 = not even a valid id in the URL: also just "not found".
      if (error instanceof ApiError && [404, 422].includes(error.status))
        notFound();
      throw error;
    }
  },
);

/** Team of an organization (owners first). 100 = backend page maximum. */
export const getMembers = cache(
  (organizationId: string): Promise<Page<Member>> =>
    authedGet<Page<Member>>(
      `/organizations/${encodeURIComponent(organizationId)}/members?limit=100`,
    ),
);

/** Invitations of an organization, newest first (owners/admins only). */
export const getInvitations = cache(
  async (organizationId: string): Promise<Invitation[]> =>
    (
      await authedGet<Page<Invitation>>(
        `/organizations/${encodeURIComponent(organizationId)}/invitations?limit=100`,
      )
    ).items,
);

/** Pending invitations addressed to the current user's email (their inbox). */
export const getMyInvitations = cache(async (): Promise<MyInvitation[]> => {
  try {
    return await authedGet<MyInvitation[]>("/users/me/invitations");
  } catch (error) {
    // Email not confirmed yet: the inbox stays empty (the banner explains why).
    if (error instanceof ApiError && error.code === "email_not_verified")
      return [];
    throw error;
  }
});

/**
 * The signed-in user, or null — for pages that also work signed out
 * (the invitation page). Never redirects.
 */
export const getOptionalUser = cache(async (): Promise<User | null> => {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await api<User>("/users/me", { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

/** Invitation details from the emailed token, or null if the link is invalid. */
export const getInvitationPreview = cache(
  async (token: string): Promise<InvitationPreview | null> => {
    if (!token) return null;
    try {
      // POST with the token in the body: it never appears in backend URLs/logs.
      return await api<InvitationPreview>("/invitations/preview", {
        method: "POST",
        body: { token },
      });
    } catch (error) {
      if (error instanceof ApiError && [404, 422].includes(error.status))
        return null;
      throw error;
    }
  },
);

export type DocumentQuery = {
  q?: string;
  category?: string;
  type?: string;
  sort?: string;
  status?: string;
  page?: number;
};

export const DOCUMENTS_PAGE_SIZE = 20;

/** One page of an organization's documents, with search/filters from the URL. */
export const getDocuments = cache(
  (
    organizationId: string,
    query: DocumentQuery,
  ): Promise<Page<DocumentItem>> => {
    const params = new URLSearchParams();
    for (const key of ["q", "category", "type", "sort", "status"] as const)
      if (query[key]) params.set(key, query[key]);
    params.set("limit", String(DOCUMENTS_PAGE_SIZE));
    params.set("offset", String(((query.page ?? 1) - 1) * DOCUMENTS_PAGE_SIZE));
    return authedGet<Page<DocumentItem>>(
      `/organizations/${encodeURIComponent(organizationId)}/documents?${params}`,
    );
  },
);

/** One document, or the 404 page (not in this organization / deleted). */
export const getDocument = cache(
  async (organizationId: string, documentId: string): Promise<DocumentItem> => {
    try {
      return await authedGet<DocumentItem>(
        `/organizations/${encodeURIComponent(organizationId)}/documents/${encodeURIComponent(documentId)}`,
      );
    } catch (error) {
      if (error instanceof ApiError && [404, 422].includes(error.status))
        notFound();
      throw error;
    }
  },
);

export const PAGES_PER_VIEW = 10;

/** Extracted text, a few pages at a time (the "View text" panel). */
export const getDocumentPages = cache(
  (
    organizationId: string,
    documentId: string,
    view: number,
  ): Promise<Page<DocumentPageText>> =>
    authedGet<Page<DocumentPageText>>(
      `/organizations/${encodeURIComponent(organizationId)}/documents/${encodeURIComponent(documentId)}/pages?limit=${PAGES_PER_VIEW}&offset=${(view - 1) * PAGES_PER_VIEW}`,
    ),
);

/** The current user's conversations in this organization (private). */
export const getConversations = cache(
  async (organizationId: string): Promise<Conversation[]> =>
    (
      await authedGet<Page<Conversation>>(
        `/organizations/${encodeURIComponent(organizationId)}/conversations?limit=100`,
      )
    ).items,
);

/** One conversation with its messages, or the 404 page. */
export const getConversation = cache(
  async (
    organizationId: string,
    conversationId: string,
  ): Promise<ConversationDetail> => {
    try {
      return await authedGet<ConversationDetail>(
        `/organizations/${encodeURIComponent(organizationId)}/conversations/${encodeURIComponent(conversationId)}`,
      );
    } catch (error) {
      if (error instanceof ApiError && [404, 422].includes(error.status))
        notFound();
      throw error;
    }
  },
);

export const getDocumentCategories = cache(
  (organizationId: string): Promise<CategoryCount[]> =>
    authedGet<CategoryCount[]>(
      `/organizations/${encodeURIComponent(organizationId)}/documents/categories`,
    ),
);

/** For Server Actions that need the token (they must check auth themselves). */
export async function requireAccessToken(): Promise<string> {
  const token = await getAccessToken();
  if (!token) redirect(SESSION_EXPIRED_PATH);
  return token;
}

/** Plan, usage, plans catalog and invoices (owner/admin), or the 404 page. */
export const getBilling = cache(
  async (organizationId: string): Promise<BillingOverview> =>
    authedGet<BillingOverview>(
      `/organizations/${encodeURIComponent(organizationId)}/billing`,
    ),
);

/** What the dev checkout page is selling (null = invalid/expired/not yours). */
export async function getCheckoutSession(
  session: string,
): Promise<{ session: CheckoutSession | null; error?: string }> {
  try {
    return {
      session: await authedGet<CheckoutSession>(
        `/billing/dev/sessions/${encodeURIComponent(session)}`,
      ),
    };
  } catch (error) {
    if (error instanceof ApiError && error.status !== 401)
      return { session: null, error: error.message };
    throw error;
  }
}

/** The organization's activity log (owners only), newest first. */
export const getAuditLogs = cache(
  async (
    organizationId: string,
    { page = 1, action }: { page?: number; action?: string },
  ): Promise<Page<AuditLogItem>> => {
    const params = new URLSearchParams({
      limit: "50",
      offset: String((page - 1) * 50),
    });
    if (action) params.set("action", action);
    return authedGet<Page<AuditLogItem>>(
      `/organizations/${encodeURIComponent(organizationId)}/audit-logs?${params}`,
    );
  },
);
