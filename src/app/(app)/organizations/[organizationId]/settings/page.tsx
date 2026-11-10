import { Building2, Lock, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { Field } from "@/components/ui/field";
import { cn, delay } from "@/lib/cn";
import { getOrganization } from "@/lib/dal";
import { can } from "@/lib/organizations";

import { DeleteOrganizationForm } from "./delete-form";
import { RenameOrganizationForm } from "./rename-form";

export const metadata: Metadata = { title: "Organization settings" };

type Props = PageProps<"/organizations/[organizationId]/settings">;

export default function OrganizationSettingsPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="h-72 animate-pulse rounded-3xl bg-white/[0.04]" />
      }
    >
      <Settings params={params} />
    </Suspense>
  );
}

async function Settings({ params }: Pick<Props, "params">) {
  const { organizationId } = await params;
  const org = await getOrganization(organizationId);

  return (
    <div className="space-y-8">
      <Section
        index={0}
        icon={<Building2 />}
        title="General"
        description="The name every member sees."
      >
        {can(org, "org:update") ? (
          <RenameOrganizationForm organizationId={org.id} name={org.name} />
        ) : (
          <div className="space-y-4">
            <Field
              id="organization-name-readonly"
              label="Organization name"
              value={org.name}
              readOnly
              icon={<Building2 />}
            />
            <ReadOnlyNote>Only owners and admins can rename it.</ReadOnlyNote>
          </div>
        )}
      </Section>

      <Section
        index={1}
        icon={<TriangleAlert />}
        title="Danger zone"
        description="Irreversible actions. Take a breath first."
        danger
      >
        {can(org, "org:delete") ? (
          <DeleteOrganizationForm organizationId={org.id} name={org.name} />
        ) : (
          <ReadOnlyNote>
            Only an owner can delete the organization.
          </ReadOnlyNote>
        )}
      </Section>
    </div>
  );
}

function ReadOnlyNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-sm text-zinc-500">
      <Lock className="size-3.5" />
      {children}
    </p>
  );
}

function Section({
  index,
  icon,
  title,
  description,
  danger = false,
  children,
}: {
  index: number;
  icon: ReactNode;
  title: string;
  description: string;
  danger?: boolean;
  children: ReactNode;
}) {
  const titleId = `${title.toLowerCase().replace(/\s+/g, "-")}-title`;
  return (
    <section
      className={cn(
        "animate-in rounded-3xl p-6 sm:p-8",
        danger ? "border border-rose-400/20 bg-rose-500/[0.03]" : "glass",
      )}
      style={delay(100 + index * 90)}
      aria-labelledby={titleId}
    >
      <div className="mb-6 flex items-start gap-4 border-b border-white/[0.06] pb-6">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl ring-1 [&_svg]:size-[18px]",
            danger
              ? "bg-rose-500/10 text-rose-300 ring-rose-400/20"
              : "bg-iris/10 text-iris-soft ring-iris/20",
          )}
        >
          {icon}
        </span>
        <div>
          <h2 id={titleId} className="text-lg font-medium text-white">
            {title}
          </h2>
          <p className="text-sm text-zinc-400">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
