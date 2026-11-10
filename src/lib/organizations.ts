/**
 * Organization helpers shared by server and client code (no secrets here).
 *
 * The backend sends each member's `permissions` with every organization. The
 * UI uses them only to decide what to SHOW — the backend checks every request
 * again. The two role rules below mirror app/core/permissions.py.
 */

import type {
  InvitationStatus,
  MembershipRole,
  Organization,
  Permission,
} from "./types";

export const ROLES: Record<
  MembershipRole,
  { label: string; summary: string; rank: number }
> = {
  owner: {
    label: "Owner",
    summary: "Full control, including roles and deleting the organization.",
    rank: 3,
  },
  admin: {
    label: "Admin",
    summary: "Manages settings, invites employees, manages employees.",
    rank: 2,
  },
  employee: {
    label: "Employee",
    summary: "Works with the organization's documents and assistant.",
    rank: 1,
  },
};

export const ROLE_ORDER: MembershipRole[] = ["owner", "admin", "employee"];

/** Human labels for every permission, in display order. */
export const PERMISSIONS: Array<{ id: Permission; label: string }> = [
  { id: "org:read", label: "View the organization" },
  { id: "members:read", label: "See the team" },
  { id: "documents:read", label: "Read and download documents" },
  { id: "documents:upload", label: "Upload documents (and edit your own)" },
  { id: "org:update", label: "Rename the organization" },
  { id: "invitations:manage", label: "Invite people" },
  { id: "members:manage", label: "Suspend or remove members" },
  { id: "documents:manage", label: "Edit or delete any document" },
  { id: "billing:read", label: "See the plan, usage and invoices" },
  { id: "members:change_role", label: "Change roles" },
  { id: "billing:manage", label: "Change the plan and pay" },
  { id: "audit:read", label: "See the activity log" },
  { id: "org:delete", label: "Delete the organization" },
];

export function can(
  org: Pick<Organization, "permissions">,
  permission: Permission,
): boolean {
  return org.permissions.includes(permission);
}

/** Owners act on everyone (they are peers); admins on employees only. */
export function canManageRole(
  actor: MembershipRole,
  target: MembershipRole,
): boolean {
  if (actor === "owner") return true;
  if (actor === "admin") return target === "employee";
  return false;
}

/** Roles `actor` may give when inviting: owners any, admins employees only. */
export function assignableRoles(actor: MembershipRole): MembershipRole[] {
  if (actor === "owner") return ROLE_ORDER;
  if (actor === "admin") return ["employee"];
  return [];
}

export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  declined: "Declined",
  revoked: "Revoked",
  expired: "Expired",
};

/**
 * The organization id in the current URL, e.g.
 * "/organizations/0193.../settings" → "0193...". "/organizations/new" → null.
 */
export function organizationIdFromPath(pathname: string): string | null {
  const match = /^\/organizations\/([^/]+)/.exec(pathname);
  if (!match || match[1] === "new") return null;
  return match[1];
}

/** Aurora gradients for organization monograms. */
const GRADIENTS = [
  "from-[#b9b0ff] via-[#e98bf5] to-[#f8c27a]",
  "from-[#5eead4] via-[#8b7cf6] to-[#e98bf5]",
  "from-[#f8c27a] via-[#fb7185] to-[#8b7cf6]",
  "from-[#8ff3e1] via-[#5eead4] to-[#b9b0ff]",
  "from-[#e98bf5] via-[#b9b0ff] to-[#5eead4]",
  "from-[#fb7185] via-[#e98bf5] to-[#b9b0ff]",
] as const;

/** Same organization → same colors, everywhere, on server and client. */
export function organizationGradient(seed: string): string {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
}

/** 2900, "EUR" → "€29" (whole amounts without decimals). */
export function formatPrice(cents: number, currency: string): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

/** Share of a limit used, 0–100 (null limit = unlimited → 0). */
export function usagePercent(used: number, limit: number | null): number {
  if (limit === null || limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

/** Audit action → sentence, e.g. "member.role_changed" → "changed a role". */
export const AUDIT_ACTIONS: Record<string, string> = {
  "organization.created": "created the organization",
  "organization.renamed": "renamed the organization",
  "organization.deleted": "deleted the organization",
  "member.removed": "removed a member",
  "member.left": "left the organization",
  "member.role_changed": "changed a member's role",
  "member.suspended": "suspended a member",
  "member.reactivated": "reactivated a member",
  "invitation.created": "invited someone",
  "invitation.revoked": "cancelled an invitation",
  "invitation.accepted": "joined through an invitation",
  "document.uploaded": "uploaded a document",
  "document.deleted": "deleted a document",
  "billing.checkout.completed": "payment received — plan changed",
  "billing.invoice.paid": "subscription renewed",
  "billing.payment.failed": "a payment failed",
  "billing.subscription.canceled": "subscription ended by the provider",
  "billing.cancelled": "cancelled the subscription",
  "billing.resumed": "resumed the subscription",
  "billing.downgraded": "moved to the Free plan",
};

export function describeAudit(action: string): string {
  return AUDIT_ACTIONS[action] ?? action;
}
