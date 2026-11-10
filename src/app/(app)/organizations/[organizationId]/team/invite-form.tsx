"use client";

import { Mail, Send } from "lucide-react";
import { useActionState } from "react";

import { inviteMember } from "@/app/actions/team";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { ROLES } from "@/lib/organizations";
import { initialFormState, type MembershipRole } from "@/lib/types";

export function InviteForm({
  organizationId,
  roles,
}: {
  organizationId: string;
  /** Roles the current user may give (owners: all; admins: employee). */
  roles: MembershipRole[];
}) {
  const [state, formAction, pending] = useActionState(
    inviteMember.bind(null, organizationId),
    initialFormState,
  );
  const selected =
    (state.values?.role as MembershipRole | undefined) ??
    (roles.includes("employee") ? "employee" : roles[0]);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status === "success" && (
        <Alert tone="success">
          {state.message}{" "}
          <span className="opacity-75">
            (In development, the link is printed in the backend terminal.)
          </span>
        </Alert>
      )}
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}

      {/* key: after each success the email field comes back empty */}
      <Field
        key={state.submittedAt ?? 0}
        id="invite-email"
        name="email"
        type="email"
        label="Email address"
        placeholder="colleague@company.com"
        autoComplete="off"
        required
        defaultValue={state.status === "error" ? state.values?.email : ""}
        error={state.fieldErrors?.email}
        icon={<Mail />}
      />

      <fieldset>
        <legend className="mb-2 text-[13px] font-medium tracking-wide text-zinc-300">
          Role
        </legend>
        <div
          key={`roles-${state.submittedAt ?? 0}`}
          className={cn("grid gap-2", roles.length > 1 && "sm:grid-cols-3")}
        >
          {roles.map((role) => (
            <label
              key={role}
              className="has-checked:border-iris/60 has-checked:bg-iris/10 has-focus-visible:ring-iris/50 relative cursor-pointer rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5 transition-colors hover:border-white/20 has-focus-visible:ring-2"
            >
              <input
                type="radio"
                name="role"
                value={role}
                defaultChecked={role === selected}
                className="sr-only"
              />
              <span className="block text-sm font-medium text-white">
                {ROLES[role].label}
              </span>
            </label>
          ))}
        </div>
        {roles.length === 1 && (
          <p className="mt-2 text-[12px] text-zinc-500">
            Admins invite employees. Ask an owner to invite admins or owners.
          </p>
        )}
      </fieldset>

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={pending}
          icon={<Send className="size-4" />}
        >
          {pending ? "Sending…" : "Send invitation"}
        </Button>
      </div>
    </form>
  );
}
