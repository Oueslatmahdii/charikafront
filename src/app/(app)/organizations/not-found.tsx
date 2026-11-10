import { Building2, LayoutGrid } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";

/**
 * Shown when the backend answers 404 for an organization. That means EITHER
 * it doesn't exist OR you're not a member — on purpose, we can't tell which.
 */
export default function OrganizationNotFound() {
  return (
    <section className="glass animate-in rounded-3xl px-6 py-16 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white/[0.04] text-zinc-400 ring-1 ring-white/10">
        <Building2 className="size-6" />
      </span>
      <h1 className="font-display mt-6 text-4xl text-white">
        Organization not found
      </h1>
      <p className="mx-auto mt-3 max-w-md text-[15px] text-zinc-400">
        It doesn&apos;t exist, it was deleted, or you&apos;re not a member of
        it.
      </p>
      <ButtonLink
        href="/organizations"
        className="mt-8"
        variant="secondary"
        icon={<LayoutGrid className="size-4" />}
      >
        Your organizations
      </ButtonLink>
    </section>
  );
}
