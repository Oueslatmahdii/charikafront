import { MailCheck } from "lucide-react";

import { resendVerification } from "@/app/actions/notifications";
import { ActionButton } from "@/components/ui/action-button";
import { getCurrentUser } from "@/lib/dal";

/** Shown in the app until the email address is confirmed. */
export async function VerifyEmailBanner() {
  const user = await getCurrentUser();
  if (user.email_verified) return null;
  return (
    <div
      role="status"
      className="animate-in border-amber/25 bg-amber/[0.06] mb-8 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm"
    >
      <MailCheck className="text-amber size-4 shrink-0" />
      <p className="min-w-0 flex-1 text-amber-50/90">
        Confirm your email address — we sent a link to{" "}
        <strong className="font-medium text-white">{user.email}</strong>. It
        unlocks your invitation inbox.
      </p>
      <ActionButton action={resendVerification} pendingLabel="Sending…">
        Resend email
      </ActionButton>
    </div>
  );
}
