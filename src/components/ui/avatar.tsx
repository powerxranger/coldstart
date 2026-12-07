import { cn, initials } from "@/lib/utils";

const palettes = [
  "bg-forest text-paper",
  "bg-saffron text-white",
  "bg-marigold text-forest",
  "bg-sage text-forest",
  "bg-[#2f4b3e] text-paper",
  "bg-clay text-white",
];

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const index = Array.from(name).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const sizes = {
    xs: "h-7 w-7 text-[10px]",
    sm: "h-9 w-9 text-[11px]",
    md: "h-11 w-11 text-xs",
    lg: "h-14 w-14 text-sm",
    xl: "h-20 w-20 text-lg",
  };
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide ring-1 ring-ink/10",
        palettes[index % palettes.length],
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  );
}
