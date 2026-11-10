import { LogOut } from "lucide-react";

import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/dal";

import { Avatar } from "./avatar";

/** Signed-in user + sign out. Reads the session, so it renders behind <Suspense>. */
export async function UserCard() {
  const user = await getCurrentUser();
  return (
    <div className="glass flex items-center gap-3 rounded-2xl p-3">
      <Avatar name={user.full_name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">
          {user.full_name}
        </p>
        <p className="truncate text-xs text-zinc-500">{user.email}</p>
      </div>
      <form action={logout}>
        <button
          type="submit"
          className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-white"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="size-[18px]" />
        </button>
      </form>
    </div>
  );
}

export async function UserBadge() {
  const user = await getCurrentUser();
  return <Avatar name={user.full_name} size="sm" />;
}

export function UserCardSkeleton() {
  return (
    <div
      className="h-[66px] animate-pulse rounded-2xl bg-white/[0.04]"
      aria-hidden="true"
    />
  );
}
