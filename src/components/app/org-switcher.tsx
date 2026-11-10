import { getMyOrganizations } from "@/lib/dal";

import { OrgSwitcherMenu } from "./org-switcher-menu";

/** Server part: loads the user's organizations; renders behind <Suspense>. */
export async function OrgSwitcher() {
  const organizations = await getMyOrganizations();
  return <OrgSwitcherMenu organizations={organizations} />;
}

export function OrgSwitcherSkeleton() {
  return (
    <div
      className="h-[50px] animate-pulse rounded-2xl bg-white/[0.04]"
      aria-hidden="true"
    />
  );
}
