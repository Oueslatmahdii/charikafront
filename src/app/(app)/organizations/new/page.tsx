import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CreateOrganizationForm } from "./create-organization-form";

export const metadata: Metadata = { title: "New organization" };

export default function NewOrganizationPage() {
  return (
    <div className="space-y-10">
      <header className="animate-in">
        <Link
          href="/organizations"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="size-4" />
          Organizations
        </Link>
        <p className="text-iris-soft/80 mb-3 text-xs font-medium tracking-[0.22em] uppercase">
          New workspace
        </p>
        <h1 className="font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-[1.02] tracking-tight text-white">
          Create an <em className="text-aurora pr-1">organization</em>
        </h1>
        <p className="mt-3 max-w-xl text-[15px] text-zinc-400">
          Usually your company&apos;s name. You can change it later.
        </p>
      </header>

      <CreateOrganizationForm />
    </div>
  );
}
