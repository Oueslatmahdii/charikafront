import { Check, Mail, X } from "lucide-react";

import {
  acceptInvitationById,
  declineInvitationById,
} from "@/app/actions/invitations";
import { ActionButton } from "@/components/ui/action-button";
import { delay } from "@/lib/cn";
import { getMyInvitations } from "@/lib/dal";
import { ROLES } from "@/lib/organizations";

import { LocalTime } from "./local-time";
import { OrgMonogram } from "./org-monogram";
import { RoleBadge } from "./role-badge";

/**
 * "You're invited" cards for every pending invitation addressed to the
 * current user's email. Renders nothing when there are none.
 */
export async function InvitationInbox() {
  const invitations = await getMyInvitations();
  if (invitations.length === 0) return null;

  return (
    <section
      aria-labelledby="inbox-title"
      className="animate-in border-iris/30 from-iris/[0.12] via-orchid/[0.06] relative overflow-hidden rounded-3xl border bg-gradient-to-br to-transparent p-6"
      style={delay(60)}
    >
      <div
        aria-hidden="true"
        className="bg-orchid/20 absolute -top-20 -right-16 size-56 rounded-full blur-3xl"
      />
      <div className="relative flex items-center gap-3">
        <span className="bg-iris/15 text-iris-soft ring-iris/30 relative grid size-9 place-items-center rounded-xl ring-1">
          <Mail className="size-4" />
          <span className="animate-pulse-ring bg-orchid absolute -top-0.5 -right-0.5 size-2.5 rounded-full" />
        </span>
        <div>
          <h2 id="inbox-title" className="font-medium text-white">
            {invitations.length === 1
              ? "You're invited to an organization"
              : `You're invited to ${invitations.length} organizations`}
          </h2>
          <p className="text-[13px] text-zinc-400">
            Accept to join the team, or decline.
          </p>
        </div>
      </div>

      <ul className="relative mt-5 space-y-3">
        {invitations.map((invitation) => (
          <li
            key={invitation.id}
            className="bg-ink/40 flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.07] p-4"
          >
            <OrgMonogram
              seed={invitation.organization_id}
              name={invitation.organization_name}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-white">
                {invitation.organization_name}
              </p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-zinc-400">
                {invitation.invited_by_name
                  ? `${invitation.invited_by_name} invited you as`
                  : "Invited as"}
                <RoleBadge role={invitation.role} />
                <span className="text-zinc-500">
                  · until <LocalTime iso={invitation.expires_at} mode="date" />
                </span>
              </p>
              <p className="sr-only">{ROLES[invitation.role].summary}</p>
            </div>
            <div className="flex items-start gap-2">
              <ActionButton
                action={declineInvitationById.bind(null, invitation.id)}
                variant="ghost"
                pendingLabel="Declining…"
                icon={<X className="size-3.5" />}
              >
                Decline
              </ActionButton>
              <ActionButton
                action={acceptInvitationById.bind(null, invitation.id)}
                pendingLabel="Joining…"
                icon={<Check className="size-3.5" />}
                className="border-iris/40 bg-iris/20 hover:bg-iris/30 text-white"
              >
                Accept
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
