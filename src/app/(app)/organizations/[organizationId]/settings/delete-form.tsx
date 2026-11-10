"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import { deleteOrganization } from "@/app/actions/organizations";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { initialFormState } from "@/lib/types";

/**
 * "Type the name to confirm" — a deliberate speed bump for an action that
 * affects every member. The server checks the name again before deleting.
 */
export function DeleteOrganizationForm({
  organizationId,
  name,
}: {
  organizationId: string;
  name: string;
}) {
  const [state, formAction, pending] = useActionState(
    deleteOrganization.bind(null, organizationId),
    initialFormState,
  );
  const [typed, setTyped] = useState("");
  const matches = typed.trim() === name;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}
      <div className="space-y-1 text-sm text-zinc-300">
        <p className="font-medium text-white">Delete this organization</p>
        <p className="text-zinc-400">
          It disappears immediately for{" "}
          <strong className="font-medium text-zinc-200">every member</strong>.
          This can&apos;t be undone from the app.
        </p>
      </div>
      <Field
        id="confirm"
        name="confirm"
        label={`Type “${name}” to confirm`}
        autoComplete="off"
        spellCheck={false}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        error={state.fieldErrors?.confirm}
      />
      <div className="flex justify-end">
        <Button
          type="submit"
          variant="danger"
          loading={pending}
          disabled={!matches}
          icon={<Trash2 className="size-4" />}
        >
          {pending ? "Deleting…" : "Delete organization"}
        </Button>
      </div>
    </form>
  );
}
