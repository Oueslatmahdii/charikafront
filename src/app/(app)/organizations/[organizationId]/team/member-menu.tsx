"use client";

import { MoreHorizontal, Pause, Play, UserMinus } from "lucide-react";

import { RoleBadge } from "@/components/app/role-badge";
import { ActionButton } from "@/components/ui/action-button";
import { usePopover } from "@/components/ui/use-popover";
import { cn, delay } from "@/lib/cn";
import type { FormState, MembershipRole } from "@/lib/types";

type BoundAction = () => Promise<FormState>;

/**
 * "⋯" menu on a member row. The page decides which actions to offer (from
 * the current user's permissions); each action is a Server Action with the
 * ids already bound. Errors (e.g. "last owner") show inside the menu.
 */
export function MemberMenu({
  memberName,
  roleOptions,
  statusAction,
  removeAction,
}: {
  memberName: string;
  roleOptions: Array<{ role: MembershipRole; action: BoundAction }>;
  statusAction?: { suspended: boolean; action: BoundAction };
  removeAction?: BoundAction;
}) {
  const { open, toggle, close, rootRef, triggerRef, panelId } = usePopover();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Actions for ${memberName}`}
        className={cn(
          "grid size-8 place-items-center rounded-lg transition-colors",
          open
            ? "bg-white/[0.08] text-white"
            : "text-zinc-500 hover:bg-white/[0.05] hover:text-white",
        )}
      >
        <MoreHorizontal className="size-4" />
      </button>

      {open && (
        <div
          id={panelId}
          className="animate-in bg-ink-soft/95 absolute top-full right-0 z-30 mt-2 w-64 rounded-2xl border border-white/10 p-1.5 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)] backdrop-blur-xl"
          style={delay(0)}
        >
          {roleOptions.length > 0 && (
            <>
              <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-medium tracking-[0.16em] text-zinc-500 uppercase">
                Change role
              </p>
              {roleOptions.map(({ role, action }) => (
                <ActionButton
                  key={role}
                  action={action}
                  variant="menu"
                  pendingLabel="Saving…"
                  onSuccess={close}
                >
                  Make <RoleBadge role={role} className="ml-1" />
                </ActionButton>
              ))}
              <div className="my-1.5 border-t border-white/[0.06]" />
            </>
          )}
          {statusAction && (
            <ActionButton
              action={statusAction.action}
              variant="menu"
              pendingLabel="Saving…"
              onSuccess={close}
              icon={
                statusAction.suspended ? (
                  <Play className="size-3.5" />
                ) : (
                  <Pause className="size-3.5" />
                )
              }
            >
              {statusAction.suspended ? "Reactivate access" : "Suspend access"}
            </ActionButton>
          )}
          {removeAction && (
            <ActionButton
              action={removeAction}
              variant="menu-danger"
              confirmLabel="Click again to remove"
              pendingLabel="Removing…"
              onSuccess={close}
              icon={<UserMinus className="size-3.5" />}
            >
              Remove from organization
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );
}
