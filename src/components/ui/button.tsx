import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "saffron" | "outline" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-forest text-paper border border-forest hover:bg-forest-soft shadow-[0_10px_24px_-18px_rgba(16,39,31,0.9)]",
  secondary:
    "bg-[#fffdf7] text-ink border border-ink/15 hover:border-ink/30 hover:bg-white",
  ghost: "border border-transparent text-ink/75 hover:bg-ink/5 hover:text-ink",
  saffron:
    "bg-saffron text-white border border-saffron hover:bg-[#c95523] shadow-[0_10px_24px_-18px_rgba(223,99,43,0.9)]",
  outline:
    "border border-paper/25 text-paper hover:bg-paper/10 hover:border-paper/40",
  danger: "bg-clay text-white border border-clay hover:bg-[#963e2b]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5 rounded-lg",
  md: "h-11 px-5 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-xl",
  icon: "h-10 w-10 rounded-xl justify-center",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(
    "inline-flex items-center justify-center font-medium tracking-[-0.01em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 select-none",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      className={buttonStyles({ variant, size, className })}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
