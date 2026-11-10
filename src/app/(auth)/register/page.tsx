import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthHeader, FormSkeleton } from "@/components/auth/auth-header";
import { Alert } from "@/components/ui/alert";
import { safeNextPath } from "@/lib/validation";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <>
      <AuthHeader
        eyebrow="Get started — it's free"
        title={
          <>
            Create your <em className="text-aurora">account</em>
          </>
        }
        subtitle="One account for every workspace you'll join. It takes less than a minute."
      />
      {/* ?next= and ?email= (from an invitation) are request data → Suspense. */}
      <Suspense fallback={<FormSkeleton fields={3} />}>
        <RegisterContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function RegisterContent({
  searchParams,
}: {
  searchParams: PageProps<"/register">["searchParams"];
}) {
  const params = await searchParams;
  const next =
    typeof params.next === "string" ? safeNextPath(params.next) : undefined;
  const email = typeof params.email === "string" ? params.email : undefined;

  return (
    <div className="space-y-5">
      {next?.startsWith("/invitations/") && (
        <Alert tone="info">
          Create your account, then you&apos;ll come straight back to your
          invitation.
        </Alert>
      )}
      <RegisterForm next={next} email={email} />
    </div>
  );
}
