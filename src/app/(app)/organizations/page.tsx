import { ArrowUpRight, Building2, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { InvitationInbox } from "@/components/app/invitation-inbox";
import { LocalTime } from "@/components/app/local-time";
import { OrgMonogram } from "@/components/app/org-monogram";
import { RoleBadge } from "@/components/app/role-badge";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { delay } from "@/lib/cn";
import { getMyOrganizations } from "@/lib/dal";
import type { Organization } from "@/lib/types";

export const metadata: Metadata = { title: "Organizations" };

export default function OrganizationsPage({
  searchParams,
}: PageProps<"/organizations">) {
  return (
    <div className="space-y-10">
      <header className="animate-in flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-iris-soft/80 mb-3 text-xs font-medium tracking-[0.22em] uppercase">
            Workspaces
          </p>
          <h1 className="font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-[1.02] tracking-tight text-white">
            Your <em className="text-aurora pr-1">organizations</em>
          </h1>
          <p className="mt-3 max-w-xl text-[15px] text-zinc-400">
            Each organization is a private workspace: its documents, team and
            assistant are never visible to anyone outside it.
          </p>
        </div>
        <ButtonLink
          href="/organizations/new"
          icon={<Plus className="size-4" />}
        >
          New organization
        </ButtonLink>
      </header>

      <Suspense fallback={<ListSkeleton />}>
        <OrganizationList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrganizationList({
  searchParams,
}: {
  searchParams: PageProps<"/organizations">["searchParams"];
}) {
  const [organizations, params] = await Promise.all([
    getMyOrganizations(),
    searchParams,
  ]);

  return (
    <div className="space-y-6">
      <InvitationInbox />
      {params.left !== undefined && (
        <Alert tone="info" title="You left the organization">
          You no longer have access to it. An admin can invite you again.
        </Alert>
      )}
      {params.deleted !== undefined && (
        <Alert tone="success" title="Organization deleted">
          It&apos;s no longer visible to any of its members.
        </Alert>
      )}
      {organizations.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {organizations.map((org, index) => (
            <OrganizationCard key={org.id} org={org} index={index} />
          ))}
          <li
            className="animate-in"
            style={delay(120 + organizations.length * 70)}
          >
            <Link
              href="/organizations/new"
              className="group hover:border-iris/40 hover:bg-iris/[0.04] grid h-full min-h-44 place-items-center rounded-3xl border border-dashed border-white/12 p-6 text-center transition-colors"
            >
              <span>
                <span className="group-hover:bg-iris/15 group-hover:text-iris-soft mx-auto grid size-11 place-items-center rounded-xl bg-white/[0.04] text-zinc-400 ring-1 ring-white/10 transition-all group-hover:scale-105">
                  <Plus className="size-5" />
                </span>
                <span className="mt-3 block text-sm font-medium text-zinc-300 group-hover:text-white">
                  Create another
                </span>
              </span>
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}

function OrganizationCard({
  org,
  index,
}: {
  org: Organization;
  index: number;
}) {
  return (
    <li className="animate-in" style={delay(120 + index * 70)}>
      <Link
        href={`/organizations/${org.id}`}
        className="glass group relative flex h-full min-h-44 flex-col overflow-hidden rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-white/15"
      >
        {/* glow that follows the monogram colors on hover */}
        <span
          aria-hidden="true"
          className="bg-iris/20 absolute -top-16 -right-16 size-40 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
        />
        <div className="relative flex items-start justify-between gap-4">
          <OrgMonogram seed={org.id} name={org.name} size="md" />
          <ArrowUpRight className="size-5 text-zinc-600 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
        </div>
        <div className="relative mt-auto pt-6">
          <p className="truncate text-lg font-medium text-white">{org.name}</p>
          <div className="mt-2 flex items-center gap-3 text-[13px] text-zinc-500">
            <RoleBadge role={org.role} />
            <span>
              Since <LocalTime iso={org.created_at} mode="date" />
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}

function EmptyState() {
  return (
    <section className="glass animate-in relative overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12">
      <div aria-hidden="true" className="bg-grid absolute inset-0 opacity-40" />
      <div
        aria-hidden="true"
        className="bg-orchid/15 absolute top-1/2 left-1/2 size-72 -translate-1/2 rounded-full blur-3xl"
      />
      <div className="relative">
        {/* three floating monograms */}
        <div aria-hidden="true" className="mx-auto mb-8 flex w-fit items-end">
          <OrgMonogram
            seed="c"
            name="Co"
            size="md"
            className="animate-float translate-y-2 -rotate-12 opacity-70"
          />
          <OrgMonogram
            seed="a"
            name="Acme"
            size="lg"
            className="animate-float relative z-10 -mx-2"
          />
          <OrgMonogram
            seed="b"
            name="Biz"
            size="md"
            className="animate-float translate-y-2 rotate-12 opacity-70"
          />
        </div>
        <h2 className="font-display text-3xl text-white sm:text-4xl">
          Start your first workspace
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-zinc-400">
          Create an organization for your company. You&apos;ll be its owner, and
          soon you&apos;ll be able to invite your team and upload documents.
        </p>
        <ButtonLink
          href="/organizations/new"
          size="lg"
          className="mt-8"
          icon={<Building2 className="size-4" />}
        >
          Create an organization
        </ButtonLink>
      </div>
    </section>
  );
}

function ListSkeleton() {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      aria-busy="true"
      aria-label="Loading"
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-44 animate-pulse rounded-3xl bg-white/[0.04]"
        />
      ))}
    </div>
  );
}
