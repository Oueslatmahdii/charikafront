"use client";

import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { passwordStrength } from "@/lib/password-strength";

import { Field, inputClass } from "./field";

const meterColors = [
  "bg-white/10",
  "bg-rose",
  "bg-amber",
  "bg-iris-soft",
  "bg-mint",
];

export function StrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn(
              "h-1 flex-1 rounded-full transition-all duration-500 ease-out",
              score >= step ? meterColors[score] : "bg-white/10",
              score >= step && "shadow-[0_0_12px_currentColor]",
            )}
          />
        ))}
      </div>
      <p className="flex justify-between text-[12px] text-zinc-500">
        <span>
          {password ? (
            <>
              Strength: <span className="text-zinc-300">{label}</span>
            </>
          ) : (
            "Use 8+ characters. Longer is stronger."
          )}
        </span>
        <span className="tabular-nums">
          {password.length > 0 && `${password.length}/128`}
        </span>
      </p>
    </div>
  );
}

type PasswordFieldProps = {
  name: string;
  label: string;
  error?: string;
  autoComplete: "current-password" | "new-password";
  showStrength?: boolean;
  aside?: ReactNode;
  placeholder?: string;
};

export function PasswordField({
  name,
  label,
  error,
  autoComplete,
  showStrength,
  aside,
  placeholder,
}: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");

  return (
    <Field
      id={id}
      label={label}
      error={error}
      aside={aside}
      icon={<LockKeyhole />}
      hint={showStrength ? <StrengthMeter password={value} /> : undefined}
    >
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder ?? "••••••••••"}
        required
        maxLength={128}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error ? `${id}-error` : showStrength ? `${id}-hint` : undefined
        }
        className={cn(inputClass, "pr-12 pl-11")}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-2 text-zinc-500 transition-colors hover:bg-white/5 hover:text-zinc-200"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
      >
        {visible ? (
          <EyeOff className="size-[18px]" />
        ) : (
          <Eye className="size-[18px]" />
        )}
      </button>
    </Field>
  );
}
