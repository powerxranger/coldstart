import { cn, scoreLabel } from "@/lib/utils";

export function ScoreDial({
  score,
  size = "md",
  showLabel = false,
  className,
}: {
  score: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}) {
  const rounded = Math.round(score);
  const color =
    rounded >= 85 ? "var(--forest)" : rounded >= 72 ? "var(--saffron)" : "var(--sage)";
  const sizes = {
    sm: "h-10 w-10 text-[11px]",
    md: "h-14 w-14 text-sm",
    lg: "h-[72px] w-[72px] text-lg",
  };
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-full",
          sizes[size],
        )}
        style={{
          background: `conic-gradient(${color} ${rounded}%, #e5ddcb ${rounded}% 100%)`,
        }}
        aria-label={`${rounded} percent match`}
      >
        <span className="absolute inset-[3px] flex items-center justify-center rounded-full bg-[#fffdf7] font-mono font-medium text-ink">
          {rounded}
        </span>
      </div>
      {showLabel ? (
        <div className="leading-tight">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-ink/45">
            Match
          </div>
          <div className="text-sm font-semibold text-ink">{scoreLabel(score)}</div>
        </div>
      ) : null}
    </div>
  );
}
