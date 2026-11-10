"use client";

import { Building2 } from "lucide-react";
import { useActionState } from "react";

import { renameOrganization } from "@/app/actions/organizations";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { initialFormState } from "@/lib/types";
import { ORGANIZATION_NAME_MAX } from "@/lib/validation";

export function RenameOrganizationForm({
  organizationId,
  name,
}: {
  organizationId: string;
  name: string;
}) {
  // bind: the action receives the id as its first argument. Next.js encrypts
  // bound values, and the backend re-checks membership anyway.
  const [state, formAction, pending] = useActionState(
    renameOrganization.bind(null, organizationId),
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "success" && (
        <Alert tone="success">{state.message}</Alert>
      )}
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}
      <Field
        id="organization-name"
        name="name"
        label="Organization name"
        autoComplete="organization"
        required
        maxLength={ORGANIZATION_NAME_MAX}
        defaultValue={state.values?.name ?? name}
        error={state.fieldErrors?.name}
        icon={<Building2 />}
      />
      <div className="flex justify-end">
        <Button type="submit" loading={pending}>
          {pending ? "Saving…" : "Save name"}
        </Button>
      </div>
    </form>
  );
}
