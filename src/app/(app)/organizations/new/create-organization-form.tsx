"use client";

import { Building2, FileText, Sparkles, Users } from "lucide-react";
import { useActionState, useState } from "react";

import { createOrganization } from "@/app/actions/organizations";
import { OrgMonogram } from "@/components/app/org-monogram";
import { RoleBadge } from "@/components/app/role-badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { delay } from "@/lib/cn";
import { initialFormState } from "@/lib/types";
import { ORGANIZATION_NAME_MAX } from "@/lib/validation";

export function CreateOrganizationForm() {
  const [state, formAction, pending] = useActionState(
    createOrganization,
    initialFormState,
  );
  // Only drives the live preview; the form itself submits the input's value.
  const [name, setName] = useState(state.values?.name ?? "");
  const preview = name.trim();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,380px)]">
      <form
        action={formAction}
        noValidate
        className="glass animate-in space-y-6 rounded-3xl p-6 sm:p-8"
        style={delay(100)}
      >
        {state.status === "error" && state.message && (
          <Alert tone="error">{state.message}</Alert>
        )}
        <Field
          id="new-organization-name"
          name="name"
          label="Organization name"
          placeholder="e.g. Atlas Logistics"
          autoComplete="organization"
          autoFocus
          required
          maxLength={ORGANIZATION_NAME_MAX}
          defaultValue={state.values?.name}
          onChange={(event) => setName(event.target.value)}
          error={state.fieldErrors?.name}
          icon={<Building2 />}
          hint={`${preview.length}/${ORGANIZATION_NAME_MAX} characters`}
        />
        <p className="text-[13px] leading-relaxed text-zinc-500">
          You&apos;ll become the organization&apos;s{" "}
          <strong className="font-medium text-zinc-300">owner</strong>: you can
          rename or delete it, and soon invite your team.
        </p>
        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={pending}>
            {pending ? "Creating…" : "Create organization"}
          </Button>
        </div>
      </form>

      {/* Live preview of the workspace card */}
      <aside
        aria-label="Preview"
        className="animate-in relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-b from-white/[0.05] to-transparent p-6"
        style={delay(200)}
      >
        <div
          aria-hidden="true"
          className="bg-iris/20 absolute -top-24 -right-24 size-64 rounded-full blur-3xl"
        />
        <p className="relative text-[11px] font-medium tracking-[0.18em] text-zinc-500 uppercase">
          Preview
        </p>
        <div className="relative mt-6 flex items-center gap-4">
          <OrgMonogram
            seed={preview || "preview"}
            name={preview || "?"}
            size="lg"
            className="transition-all duration-500"
          />
          <div className="min-w-0">
            <p className="truncate text-xl font-medium text-white">
              {preview || (
                <span className="text-zinc-600">Your organization</span>
              )}
            </p>
            <RoleBadge role="owner" className="mt-1.5" />
          </div>
        </div>
        <ul className="relative mt-8 space-y-3 text-sm text-zinc-400">
          {[
            { icon: Users, text: "Invite teammates with roles" },
            { icon: FileText, text: "A private document library" },
            { icon: Sparkles, text: "An AI assistant that knows your files" },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <span className="text-iris-soft grid size-7 place-items-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.06]">
                <Icon className="size-3.5" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
