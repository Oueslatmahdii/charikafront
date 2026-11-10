import { Crown, ShieldCheck, UserRound } from "lucide-react";

import { cn } from "@/lib/cn";
import { ROLES } from "@/lib/organizations";
import type { MembershipRole } from "@/lib/types";

const styles: Record<
  MembershipRole,
  { className: string; icon: typeof Crown }
> = {
  owner: {
    className: "bg-amber/10 text-amber ring-amber/25",
    icon: Crown,
  },
  admin: {
    className: "bg-iris/12 text-iris-soft ring-iris/25",
    icon: ShieldCheck,
  },
  employee: {
    className: "bg-mint/10 text-mint ring-mint/20",
    icon: UserRound,
  },
};

export function RoleBadge({
  role,
  className,
}: {
  role: MembershipRole;
  className?: string;
}) {
  const { className: tone, icon: Icon } = styles[role];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1",
        tone,
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {ROLES[role].label}
    </span>
  );
}
