import { KeyRound, LogOut, MonitorSmartphone, UserRound } from "lucide-react";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { logout } from "@/app/actions/auth";
import { Avatar } from "@/components/app/avatar";
import { LocalTime } from "@/components/app/local-time";
import { Button } from "@/components/ui/button";
import { delay } from "@/lib/cn";
import { getCurrentUser } from "@/lib/dal";

import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="space-y-10">
      <header className="animate-in">
        <p className="text-iris-soft/80 mb-3 text-xs font-medium tracking-[0.22em] uppercase">
          Settings
        </p>
        <h1 className="font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-[1.02] tracking-tight text-white">
          Your <em className="text-aurora pr-1">account</em>
        </h1>
        <p className="mt-3 text-[15px] text-zinc-400">
          Manage your profile, password and sessions.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-72 animate-pulse rounded-3xl bg-white/[0.04]" />
        }
      >
        <ProfileSection />
      </Suspense>

      <Section
        id="security"
        index={1}
        icon={<KeyRound />}
        title="Password"
        description="Use a long passphrase you don't use anywhere else."
      >
        <PasswordForm />
      </Section>

      <Section
        index={2}
        icon={<MonitorSmartphone />}
        title="Session"
        description="Sign out of CharikaIA on this device."
      >
        <form action={logout} className="flex justify-end">
          <Button
            type="submit"
            variant="danger"
            icon={<LogOut className="size-4" />}
          >
            Sign out
          </Button>
        </form>
      </Section>
    </div>
  );
}

async function ProfileSection() {
  const user = await getCurrentUser();
  return (
    <Section
      index={0}
      icon={<UserRound />}
      title="Profile"
      description="How you appear to your future teammates."
    >
      <div className="mb-8 flex items-center gap-5">
        <Avatar name={user.full_name} size="xl" />
        <div>
          <p className="text-lg font-medium text-white">{user.full_name}</p>
          <p className="text-sm text-zinc-400">
            Member since <LocalTime iso={user.created_at} mode="date" />
          </p>
        </div>
      </div>
      <ProfileForm fullName={user.full_name} email={user.email} />
    </Section>
  );
}

function Section({
  id,
  index,
  icon,
  title,
  description,
  children,
}: {
  id?: string;
  index: number;
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="glass animate-in scroll-mt-24 rounded-3xl p-6 sm:p-8"
      style={delay(100 + index * 90)}
      aria-labelledby={`${title}-title`}
    >
      <div className="mb-6 flex items-start gap-4 border-b border-white/[0.06] pb-6">
        <span className="bg-iris/10 text-iris-soft ring-iris/20 grid size-10 shrink-0 place-items-center rounded-xl ring-1 [&_svg]:size-[18px]">
          {icon}
        </span>
        <div>
          <h2 id={`${title}-title`} className="text-lg font-medium text-white">
            {title}
          </h2>
          <p className="text-sm text-zinc-400">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
