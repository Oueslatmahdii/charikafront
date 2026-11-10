import {
  CalendarClock,
  CircleSlash,
  Hourglass,
  LogIn,
  Mail,
  UserPlus,
} from "lucide-react";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { switchAccount } from "@/app/actions/invitations";
import { LocalTime } from "@/components/app/local-time";
import { OrgMonogram } from "@/components/app/org-monogram";
import { RoleBadge } from "@/components/app/role-badge";
import { Aurora } from "@/components/brand/aurora";
import { Logo } from "@/components/brand/logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { getInvitationPreview, getOptionalUser } from "@/lib/dal";
import { ROLES } from "@/lib/organizations";

import { InvitationActions } from "./invitation-actions";

export const metadata: Metadata = {
  title: "Invitation",
  // The URL contains the invitation token: never send it to other sites.
  referrer: "no-referrer",
};

/**
 * Opened from the invitation email: /invitations/accept?token=...
 * Works signed out (shows the invitation, offers sign in / sign up and comes
 * back here afterwards) and signed in (accept / decline).
 */
export default function AcceptInvitationPage({
  searchParams,
}: PageProps<"/invitations/accept">) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-12">
      <Aurora intensity="soft" />
      <div className="relative w-full max-w-lg">
        <div className="mb-10 flex justify-center">
          <Logo />
        </div>
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04]" />
          }
        >
          <Invitation searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Invitation({
  searchParams,
}: {
  searchParams: PageProps<"/invitations/accept">["searchParams"];
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  const [preview, user] = await Promise.all([
    getInvitationPreview(token),
    getOptionalUser(),
  ]);
  const here = `/invitations/accept?token=${encodeURIComponent(token)}`;

  if (!preview)
    return (
      <Notice icon={<CircleSlash />} title="This invitation link is invalid">
        The link may be incomplete, or the organization no longer exists. Ask
        the person who invited you to send a new invitation.
      </Notice>
    );

  if (preview.status === "expired")
    return (
      <Notice icon={<Hourglass />} title="This invitation has expired">
        Ask {preview.invited_by_name ?? "the person who invited you"} to send a
        new link to join <strong>{preview.organization_name}</strong>.
      </Notice>
    );

  if (preview.status !== "pending")
    return (
      <Notice icon={<CircleSlash />} title="This invitation can't be used">
        It was already accepted, declined or cancelled.
        {user && (
          <ButtonLink
            href="/organizations"
            variant="secondary"
            className="mt-6"
          >
            Your organizations
          </ButtonLink>
        )}
      </Notice>
    );

  const wrongAccount = user !== null && user.email !== preview.email;

  return (
    <section className="glass animate-in overflow-hidden rounded-3xl">
      <div className="relative px-6 pt-10 pb-8 text-center sm:px-10">
        <div
          aria-hidden="true"
          className="bg-iris/25 absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full blur-3xl"
        />
        <OrgMonogram
          seed={preview.organization_id}
          name={preview.organization_name}
          size="xl"
          className="animate-float relative mx-auto"
        />
        <p className="relative mt-7 text-sm text-zinc-400">
          {preview.invited_by_name ? (
            <>
              <strong className="font-medium text-zinc-200">
                {preview.invited_by_name}
              </strong>{" "}
              invited you to join
            </>
          ) : (
            "You're invited to join"
          )}
        </p>
        <h1 className="font-display relative mt-1 text-[2.6rem] leading-tight text-white">
          {preview.organization_name}
        </h1>
        <div className="relative mt-3 flex items-center justify-center gap-2 text-sm text-zinc-400">
          as <RoleBadge role={preview.role} />
        </div>
        <p className="relative mx-auto mt-3 max-w-sm text-[13px] text-zinc-500">
          {ROLES[preview.role].summary}
        </p>
      </div>

      <dl className="grid grid-cols-2 border-y border-white/[0.06] text-[13px]">
        <div className="flex items-center gap-2 border-r border-white/[0.06] px-6 py-4">
          <Mail className="size-4 shrink-0 text-zinc-500" />
          <div className="min-w-0">
            <dt className="text-zinc-500">For</dt>
            <dd className="truncate text-zinc-200">{preview.email}</dd>
          </div>
        </div>
        <div className="flex items-center gap-2 px-6 py-4">
          <CalendarClock className="size-4 shrink-0 text-zinc-500" />
          <div>
            <dt className="text-zinc-500">Valid until</dt>
            <dd className="text-zinc-200">
              <LocalTime iso={preview.expires_at} mode="date" />
            </dd>
          </div>
        </div>
      </dl>

      <div className="px-6 py-6 sm:px-10">
        {user === null ? (
          <div className="space-y-3">
            <p className="text-center text-sm text-zinc-400">
              Sign in or create an account with{" "}
              <strong className="text-zinc-200">{preview.email}</strong> to
              accept.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <ButtonLink
                href={`/register?email=${encodeURIComponent(preview.email)}&next=${encodeURIComponent(here)}`}
                icon={<UserPlus className="size-4" />}
              >
                Create account
              </ButtonLink>
              <ButtonLink
                href={`/login?next=${encodeURIComponent(here)}`}
                variant="secondary"
                icon={<LogIn className="size-4" />}
              >
                Sign in
              </ButtonLink>
            </div>
          </div>
        ) : wrongAccount ? (
          <div className="space-y-4 text-center">
            <p className="text-amber text-sm">
              You&apos;re signed in as{" "}
              <strong className="font-medium">{user.email}</strong>, but this
              invitation is for{" "}
              <strong className="font-medium">{preview.email}</strong>.
            </p>
            <form action={switchAccount.bind(null, here)}>
              <Button type="submit" variant="secondary">
                Sign in with {preview.email}
              </Button>
            </form>
          </div>
        ) : (
          <InvitationActions token={token} />
        )}
      </div>
    </section>
  );
}

function Notice({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="glass animate-in rounded-3xl px-6 py-12 text-center sm:px-10">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white/[0.04] text-zinc-400 ring-1 ring-white/10 [&_svg]:size-6">
        {icon}
      </span>
      <h1 className="font-display mt-6 text-3xl text-white">{title}</h1>
      <div className="mx-auto mt-3 max-w-sm text-[15px] text-zinc-400">
        {children}
      </div>
      <ButtonLink href="/" variant="ghost" className="mt-6">
        Go to CharikaIA
      </ButtonLink>
    </section>
  );
}
