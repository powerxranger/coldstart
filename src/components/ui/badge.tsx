import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "saffron" | "forest" | "sage" | "clay" | "outline" | "sand";

const variants: Record<Variant, string> = {
  default: "bg-ink/5 text-ink/75 border-ink/10",
  saffron: "bg-saffron/10 text-[#9d3f16] border-saffron/20",
  forest: "bg-forest/8 text-forest border-forest/15",
  sage: "bg-sage/20 text-[#294738] border-sage/40",
  clay: "bg-clay/10 text-clay border-clay/20",
  outline: "bg-transparent text-ink/65 border-ink/15",
  sand: "bg-cream text-ink/70 border-ink/10",
};

export function Badge({
  children,
  variant = "default",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
