import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthHeader, FormSkeleton } from "@/components/auth/auth-header";
import { Alert } from "@/components/ui/alert";

import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Choose a new password" };

/** Opened from the email link: /reset-password?token=... */
export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  return (
    <>
      <AuthHeader
        eyebrow="Account recovery"
        title={
          <>
            Choose a <em className="text-aurora">new password</em>
          </>
        }
        subtitle="Make it long and memorable — a short sentence works great."
      />
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <ResetContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ResetContent({
  searchParams,
}: {
  searchParams: PageProps<"/reset-password">["searchParams"];
}) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token) {
    return (
      <Alert tone="error" title="This link is incomplete">
        Open the link from your email again, or{" "}
        <Link
          href="/forgot-password"
          className="font-medium text-white underline underline-offset-4"
        >
          request a new one
        </Link>
        .
      </Alert>
    );
  }
  return <ResetPasswordForm token={token} />;
}
