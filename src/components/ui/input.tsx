import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-xl border border-ink/15 bg-[#fffdf7] px-3.5 py-2.5 text-sm text-ink transition-colors placeholder:text-ink/35 hover:border-ink/25 focus:border-forest focus:ring-2 focus:ring-forest/10 focus:outline-none disabled:opacity-50";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, "h-11", className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, "min-h-24 resize-y", className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(base, "h-11 appearance-none pr-9", className)} {...props}>
      {children}
    </select>
  );
}

export function Label({
  children,
  className,
  hint,
  htmlFor,
}: {
  children: React.ReactNode;
  className?: string;
  hint?: string;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn("mb-1.5 flex items-baseline justify-between gap-3", className)}
    >
      <span className="text-[12px] font-semibold tracking-wide text-ink/75">{children}</span>
      {hint ? <span className="text-[11px] text-ink/45">{hint}</span> : null}
    </label>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label ? (
        <Label htmlFor={htmlFor} hint={hint}>
          {label}
        </Label>
      ) : null}
      {children}
    </div>
  );
}
