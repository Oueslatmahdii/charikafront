import type { Metadata } from "next";

import { AuthHeader } from "@/components/auth/auth-header";

import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeader
        eyebrow="Account recovery"
        title={
          <>
            Forgot your <em className="text-aurora">password?</em>
          </>
        }
        subtitle="Enter your email and we'll send you a secure link to choose a new one."
      />
      <ForgotPasswordForm showDevHint={process.env.NODE_ENV !== "production"} />
    </>
  );
}
