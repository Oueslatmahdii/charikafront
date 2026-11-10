import { Suspense } from "react";

import { OrgMonogram } from "@/components/app/org-monogram";
import { OrgTabs } from "@/components/app/org-tabs";
import { RoleBadge } from "@/components/app/role-badge";
import { getOrganization } from "@/lib/dal";
import { can } from "@/lib/organizations";

/**
 * Everything under /organizations/<id>: organization header + tabs.
 * The organization is loaded through the backend, which answers 404 unless
 * the user is an active member → our not-found page.
 */
export default function OrganizationLayout({
  children,
  params,
}: LayoutProps<"/organizations/[organizationId]">) {
  return (
    <div className="space-y-8">
      <Suspense fallback={<HeaderSkeleton />}>
        <OrganizationHeader params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function OrganizationHeader({
  params,
}: {
  params: LayoutProps<"/organizations/[organizationId]">["params"];
}) {
  const { organizationId } = await params;
  const org = await getOrganization(organizationId);

  return (
    <header className="animate-in space-y-7">
      <div className="flex items-center gap-5">
        <OrgMonogram seed={org.id} name={org.name} size="xl" />
        <div className="min-w-0">
          <p className="text-iris-soft/80 mb-2 text-xs font-medium tracking-[0.22em] uppercase">
            Organization
          </p>
          <h1 className="font-display truncate text-[clamp(2.1rem,4.5vw,3.2rem)] leading-[1.02] tracking-tight text-white">
            {org.name}
          </h1>
          <div className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
            <span>Your role</span>
            <RoleBadge role={org.role} />
          </div>
        </div>
      </div>
      <OrgTabs
        organizationId={org.id}
        showBilling={can(org, "billing:read")}
        showActivity={can(org, "audit:read")}
      />
    </header>
  );
}

function HeaderSkeleton() {
  return (
    <div className="space-y-7" aria-busy="true" aria-label="Loading">
      <div className="flex items-center gap-5">
        <div className="size-20 animate-pulse rounded-[22px] bg-white/[0.06]" />
        <div className="space-y-3">
          <div className="h-3 w-24 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-10 w-72 max-w-full animate-pulse rounded-xl bg-white/[0.06]" />
        </div>
      </div>
      <div className="h-10 w-64 animate-pulse rounded-xl bg-white/[0.04]" />
    </div>
  );
}
