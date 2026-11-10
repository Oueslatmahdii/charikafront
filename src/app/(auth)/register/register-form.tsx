"use client";

import { ArrowRight, Mail, UserRound } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";

import { register } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { initialFormState } from "@/lib/types";

export function RegisterForm({
  next,
  email,
}: {
  next?: string;
  /** Pre-filled from an invitation link. */
  email?: string;
}) {
  const [state, formAction, pending] = useActionState(
    register,
    initialFormState,
  );

  return (
    <form action={formAction} className="animate-in space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}

      <Field
        id="full_name"
        name="full_name"
        label="Full name"
        placeholder="Amira Ben Salah"
        autoComplete="name"
        required
        maxLength={100}
        defaultValue={state.values?.full_name}
        error={state.fieldErrors?.full_name}
        icon={<UserRound />}
      />

      <Field
        id="email"
        name="email"
        type="email"
        label="Work email"
        placeholder="you@company.com"
        autoComplete="email"
        required
        defaultValue={state.values?.email ?? email}
        error={state.fieldErrors?.email}
        icon={<Mail />}
      />

      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        showStrength
      />

      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {pending ? "Creating your account…" : "Create account"}
        {!pending && (
          <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-0.5" />
        )}
      </Button>

      <p className="text-center text-[12px] leading-relaxed text-zinc-500">
        By creating an account you agree to keep your workspace&apos;s data safe
        — we&apos;ll do the same.
      </p>

      <p className="text-center text-sm text-zinc-400">
        Already have an account?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="font-medium text-white underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
