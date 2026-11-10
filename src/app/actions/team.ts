"use server";

/**
 * Team Server Actions: invitations (owner/admin side) and member management.
 *
 * Ids are bound on the server page (`action.bind(null, orgId, memberId)`), but
 * never trusted: the backend checks membership, permission, hierarchy and the
 * last-owner rule on every call, and answers 403/404/409 otherwise.
 */

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { errorState, orgPath, text } from "@/lib/action-helpers";
import { ApiError, api } from "@/lib/api";
import { requireAccessToken } from "@/lib/dal";
import type {
  FormState,
  Invitation,
  MembershipRole,
  MembershipStatus,
} from "@/lib/types";
import { validateEmail } from "@/lib/validation";

const ROLES: MembershipRole[] = ["owner", "admin", "employee"];

// --- Invitations ------------------------------------------------------------------

export async function inviteMember(
  organizationId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = await requireAccessToken();
  const email = text(formData, "email").trim();
  const role = text(formData, "role") as MembershipRole;
  const values = { email, role };

  const emailError = validateEmail(email);
  if (emailError)
    return { status: "error", fieldErrors: { email: emailError }, values };
  if (!ROLES.includes(role))
    return { status: "error", message: "Choose a role.", values };

  let invitation: Invitation;
  try {
    invitation = await api<Invitation>(
      orgPath(organizationId, "/invitations"),
      { method: "POST", token, body: { email, role } },
    );
  } catch (error) {
    const state = errorState(error, values);
    // These are about the email: show them on the field.
    if (
      error instanceof ApiError &&
      ["already_member", "invitation_pending"].includes(error.code)
    ) {
      state.fieldErrors = { email: state.message ?? "" };
      state.message = undefined;
    }
    return state;
  }
  refresh();
  return {
    status: "success",
    message: `Invitation sent to ${invitation.email}.`,
    values: { role }, // keep the chosen role, clear the email
    submittedAt: Date.now(),
  };
}

export async function resendInvitation(
  organizationId: string,
  invitationId: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(
      orgPath(
        organizationId,
        `/invitations/${encodeURIComponent(invitationId)}/resend`,
      ),
      { method: "POST", token },
    );
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { status: "success", message: "New link sent." };
}

export async function revokeInvitation(
  organizationId: string,
  invitationId: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(
      orgPath(
        organizationId,
        `/invitations/${encodeURIComponent(invitationId)}`,
      ),
      { method: "DELETE", token },
    );
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { status: "success", message: "Invitation cancelled." };
}

// --- Members ----------------------------------------------------------------------

async function patchMember(
  organizationId: string,
  membershipId: string,
  body: { role?: MembershipRole; status?: MembershipStatus },
  message: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(
      orgPath(organizationId, `/members/${encodeURIComponent(membershipId)}`),
      { method: "PATCH", token, body },
    );
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { status: "success", message };
}

export async function changeMemberRole(
  organizationId: string,
  membershipId: string,
  role: MembershipRole,
): Promise<FormState> {
  if (!ROLES.includes(role))
    return { status: "error", message: "Unknown role." };
  return patchMember(organizationId, membershipId, { role }, "Role changed.");
}

export async function setMemberStatus(
  organizationId: string,
  membershipId: string,
  status: MembershipStatus,
): Promise<FormState> {
  if (status !== "active" && status !== "suspended")
    return { status: "error", message: "Unknown status." };
  return patchMember(
    organizationId,
    membershipId,
    { status },
    status === "suspended" ? "Member suspended." : "Member reactivated.",
  );
}

export async function removeMember(
  organizationId: string,
  membershipId: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(
      orgPath(organizationId, `/members/${encodeURIComponent(membershipId)}`),
      { method: "DELETE", token },
    );
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { status: "success", message: "Member removed." };
}

export async function leaveOrganization(
  organizationId: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(orgPath(organizationId, "/members/me"), {
      method: "DELETE",
      token,
    });
  } catch (error) {
    return errorState(error);
  }
  refresh(); // the switcher must forget this organization
  redirect("/organizations?left=1");
}
