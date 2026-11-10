import {
  Clock,
  LogOut,
  MailPlus,
  Send,
  ShieldQuestion,
  Users,
  X,
} from "lucide-react";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import {
  changeMemberRole,
  leaveOrganization,
  removeMember,
  resendInvitation,
  revokeInvitation,
  setMemberStatus,
} from "@/app/actions/team";
import { Avatar } from "@/components/app/avatar";
import { LocalTime } from "@/components/app/local-time";
import { RoleBadge } from "@/components/app/role-badge";
import { ActionButton } from "@/components/ui/action-button";
import { cn, delay } from "@/lib/cn";
import {
  getCurrentUser,
  getInvitations,
  getMembers,
  getOrganization,
} from "@/lib/dal";
import {
  INVITATION_STATUS_LABELS,
  ROLES,
  ROLE_ORDER,
  assignableRoles,
  can,
  canManageRole,
} from "@/lib/organizations";
import type { Invitation, Member, Organization } from "@/lib/types";

import { InviteForm } from "./invite-form";
import { MemberMenu } from "./member-menu";

export const metadata: Metadata = { title: "Team" };

type Props = PageProps<"/organizations/[organizationId]/team">;

export default function TeamPage({ params }: Props) {
  return (
    <Suspense fallback={<TeamSkeleton />}>
      <Team params={params} />
    </Suspense>
  );
}

async function Team({ params }: Pick<Props, "params">) {
  const { organizationId } = await params;
  const [org, user] = await Promise.all([
    getOrganization(organizationId),
    getCurrentUser(),
  ]);
  const canInvite = can(org, "invitations:manage");
  const [members, invitations] = await Promise.all([
    getMembers(org.id),
    canInvite ? getInvitations(org.id) : Promise.resolve([]),
  ]);

  const me = members.items.find((m) => m.user_id === user.id);
  const activeOwners = members.items.filter(
    (m) => m.role === "owner" && m.status === "active",
  ).length;
  const lastOwner = me?.role === "owner" && activeOwners === 1;
  // Pending (and expired-but-not-replaced) invitations are the actionable ones.
  const open = invitations.filter((i) =>
    ["pending", "expired"].includes(i.status),
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-5">
        <section
          className="glass animate-in self-start rounded-3xl p-6 lg:col-span-3"
          style={delay(80)}
          aria-labelledby="members-title"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="members-title" className="text-lg font-medium text-white">
              Members{" "}
              <span className="text-zinc-500 tabular-nums">
                {members.total}
              </span>
            </h2>
            <RoleCounts members={members.items} />
          </div>
          <ul className="mt-5 divide-y divide-white/[0.06]">
            {members.items.map((member) => (
              <MemberRow
                key={member.id}
                org={org}
                member={member}
                isMe={member.user_id === user.id}
              />
            ))}
          </ul>
        </section>

        <div className="space-y-6 lg:col-span-2">
          {canInvite && (
            <Panel
              index={1}
              icon={<MailPlus />}
              title="Invite people"
              description="They'll get an email with a link to join."
            >
              <InviteForm
                organizationId={org.id}
                roles={assignableRoles(org.role)}
              />
            </Panel>
          )}

          {canInvite && (
            <Panel
              index={2}
              icon={<Send />}
              title="Pending invitations"
              description={
                open.length
                  ? "Waiting for an answer."
                  : "No invitations waiting for an answer."
              }
            >
              {open.length > 0 && (
                <ul className="divide-y divide-white/[0.06]">
                  {open.map((invitation) => (
                    <InvitationRow
                      key={invitation.id}
                      org={org}
                      invitation={invitation}
                    />
                  ))}
                </ul>
              )}
            </Panel>
          )}

          <Panel
            index={3}
            icon={<ShieldQuestion />}
            title="Roles"
            description="What each role can do here."
          >
            <ul className="space-y-3">
              {ROLE_ORDER.map((role) => (
                <li key={role} className="flex items-start gap-3">
                  <RoleBadge role={role} className="mt-0.5 shrink-0" />
                  <span className="text-[13px] text-zinc-400">
                    {ROLES[role].summary}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      {me && (
        <section
          className="animate-in flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-rose-400/15 bg-rose-500/[0.03] p-6"
          style={delay(400)}
          aria-labelledby="leave-title"
        >
          <div>
            <h2 id="leave-title" className="font-medium text-white">
              Leave {org.name}
            </h2>
            <p className="text-sm text-zinc-400">
              {lastOwner
                ? "You're the only owner. Make another member owner before leaving."
                : "You'll lose access immediately. Someone will need to invite you again."}
            </p>
          </div>
          {!lastOwner && (
            <ActionButton
              action={leaveOrganization.bind(null, org.id)}
              variant="danger"
              confirmLabel="Click again to leave"
              pendingLabel="Leaving…"
              icon={<LogOut className="size-3.5" />}
            >
              Leave organization
            </ActionButton>
          )}
        </section>
      )}
    </div>
  );
}

function MemberRow({
  org,
  member,
  isMe,
}: {
  org: Organization;
  member: Member;
  isMe: boolean;
}) {
  // What the UI offers. The backend re-checks all of it.
  const manageable = !isMe && canManageRole(org.role, member.role);
  const canChangeRole = manageable && can(org, "members:change_role");
  const canManageMember = manageable && can(org, "members:manage");
  const suspended = member.status === "suspended";

  return (
    <li
      className={cn(
        "flex items-center gap-4 py-3.5 first:pt-0 last:pb-0",
        suspended && "opacity-60",
      )}
    >
      <Avatar name={member.full_name} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
          <span className="truncate">{member.full_name}</span>
          {isMe && (
            <span className="rounded-full bg-white/[0.07] px-1.5 py-px text-[10px] font-medium text-zinc-300">
              You
            </span>
          )}
          {suspended && (
            <span className="rounded-full bg-rose-500/15 px-1.5 py-px text-[10px] font-medium text-rose-200">
              Suspended
            </span>
          )}
        </p>
        <p className="truncate text-[13px] text-zinc-500">
          {member.email}
          <span className="hidden sm:inline">
            {" "}
            · joined <LocalTime iso={member.joined_at} mode="date" />
          </span>
        </p>
      </div>
      <RoleBadge role={member.role} />
      {canChangeRole || canManageMember ? (
        <MemberMenu
          memberName={member.full_name}
          roleOptions={
            canChangeRole
              ? ROLE_ORDER.filter((role) => role !== member.role).map(
                  (role) => ({
                    role,
                    action: changeMemberRole.bind(
                      null,
                      org.id,
                      member.id,
                      role,
                    ),
                  }),
                )
              : []
          }
          statusAction={
            canManageMember
              ? {
                  suspended,
                  action: setMemberStatus.bind(
                    null,
                    org.id,
                    member.id,
                    suspended ? "active" : "suspended",
                  ),
                }
              : undefined
          }
          removeAction={
            canManageMember
              ? removeMember.bind(null, org.id, member.id)
              : undefined
          }
        />
      ) : (
        <span className="size-8" aria-hidden="true" />
      )}
    </li>
  );
}

function InvitationRow({
  org,
  invitation,
}: {
  org: Organization;
  invitation: Invitation;
}) {
  const expired = invitation.status === "expired";
  // Admins can only act on invitations for roles they could have created.
  const actionable = assignableRoles(org.role).includes(invitation.role);

  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-white">{invitation.email}</p>
          <p
            className={cn(
              "flex items-center gap-1.5 text-[12px]",
              expired ? "text-amber" : "text-zinc-500",
            )}
          >
            <Clock className="size-3" />
            {expired ? (
              INVITATION_STATUS_LABELS.expired
            ) : (
              <>
                Expires <LocalTime iso={invitation.expires_at} mode="date" />
              </>
            )}
          </p>
        </div>
        <RoleBadge role={invitation.role} />
      </div>
      {actionable && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          <ActionButton
            action={resendInvitation.bind(null, org.id, invitation.id)}
            pendingLabel="Sending…"
            icon={<Send className="size-3.5" />}
          >
            {expired ? "Send a new link" : "Resend"}
          </ActionButton>
          <ActionButton
            action={revokeInvitation.bind(null, org.id, invitation.id)}
            variant="ghost"
            confirmLabel="Click again to cancel it"
            pendingLabel="Cancelling…"
            icon={<X className="size-3.5" />}
          >
            Cancel invitation
          </ActionButton>
        </div>
      )}
    </li>
  );
}

function RoleCounts({ members }: { members: Member[] }) {
  return (
    <p className="flex items-center gap-3 text-[12px] text-zinc-500">
      <Users className="size-3.5" />
      {ROLE_ORDER.map((role) => {
        const count = members.filter((m) => m.role === role).length;
        return count ? (
          <span key={role}>
            {count} {ROLES[role].label.toLowerCase()}
            {count > 1 ? "s" : ""}
          </span>
        ) : null;
      })}
    </p>
  );
}

function Panel({
  index,
  icon,
  title,
  description,
  children,
}: {
  index: number;
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const titleId = `${title.toLowerCase().replace(/\s+/g, "-")}-title`;
  return (
    <section
      className="glass animate-in rounded-3xl p-6"
      style={delay(80 + index * 90)}
      aria-labelledby={titleId}
    >
      <div className="mb-5 flex items-start gap-3">
        <span className="text-iris-soft bg-iris/10 ring-iris/20 grid size-9 shrink-0 place-items-center rounded-xl ring-1 [&_svg]:size-4">
          {icon}
        </span>
        <div>
          <h2 id={titleId} className="font-medium text-white">
            {title}
          </h2>
          <p className="text-[13px] text-zinc-400">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function TeamSkeleton() {
  return (
    <div
      className="grid gap-6 lg:grid-cols-5"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04] lg:col-span-3" />
      <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04] lg:col-span-2" />
    </div>
  );
}
