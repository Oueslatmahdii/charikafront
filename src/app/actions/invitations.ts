"use server";

/**
 * Invitee-side Server Actions (the page opened from the email link).
 *
 * The token comes from the URL of OUR page and is sent to the backend in the
 * request body. The backend checks that the signed-in account's email is the
 * invited one — a forwarded link is useless to anyone else.
 */

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { errorState, orgPath } from "@/lib/action-helpers";
import { api } from "@/lib/api";
import { requireAccessToken } from "@/lib/dal";
import { clearSession, getRefreshToken } from "@/lib/session";
import type { FormState, Organization } from "@/lib/types";
import { safeNextPath } from "@/lib/validation";

export async function acceptInvitation(token: string): Promise<FormState> {
  const accessToken = await requireAccessToken();
  let organization: Organization;
  try {
    organization = await api<Organization>("/invitations/accept", {
      method: "POST",
      token: accessToken,
      body: { token },
    });
  } catch (error) {
    return errorState(error);
  }
  refresh(); // the switcher must list the new organization
  redirect(`${orgPath(organization.id)}?joined=1`);
}

export async function declineInvitation(token: string): Promise<FormState> {
  const accessToken = await requireAccessToken();
  try {
    await api("/invitations/decline", {
      method: "POST",
      token: accessToken,
      body: { token },
    });
  } catch (error) {
    return errorState(error);
  }
  return { status: "success", message: "Invitation declined." };
}

// --- Inbox (invitation id, no link needed) ------------------------------------------

export async function acceptInvitationById(id: string): Promise<FormState> {
  const accessToken = await requireAccessToken();
  let organization: Organization;
  try {
    organization = await api<Organization>(
      `/users/me/invitations/${encodeURIComponent(id)}/accept`,
      { method: "POST", token: accessToken },
    );
  } catch (error) {
    return errorState(error);
  }
  refresh();
  redirect(`${orgPath(organization.id)}?joined=1`);
}

export async function declineInvitationById(id: string): Promise<FormState> {
  const accessToken = await requireAccessToken();
  try {
    await api(`/users/me/invitations/${encodeURIComponent(id)}/decline`, {
      method: "POST",
      token: accessToken,
    });
  } catch (error) {
    return errorState(error);
  }
  refresh(); // the invitation disappears from the inbox
  return { status: "success", message: "Invitation declined." };
}

/** Signed in with the wrong account: sign out, then sign in again and come back. */
export async function switchAccount(next: string): Promise<void> {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    try {
      await api("/auth/logout", {
        method: "POST",
        body: { refresh_token: refreshToken },
      });
    } catch {
      // Signed out locally anyway.
    }
  }
  await clearSession();
  redirect(`/login?next=${encodeURIComponent(safeNextPath(next))}`);
}
