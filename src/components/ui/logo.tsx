import { cn } from "@/lib/utils";

export function Logo({
  inverted = false,
  compact = false,
  className,
}: {
  inverted?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "relative flex h-8 w-8 items-center justify-center rounded-[10px]",
          inverted ? "bg-paper text-forest" : "bg-forest text-marigold",
        )}
      >
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M16 4v24M4 16h24M7.5 7.5l17 17M24.5 7.5l-17 17"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="16" cy="16" r="3.2" fill="var(--saffron)" />
        </svg>
      </span>
      {!compact ? (
        <span
          className={cn(
            "font-serif text-[24px] leading-none tracking-[-0.02em]",
            inverted ? "text-paper" : "text-ink",
          )}
        >
          Coldstart
        </span>
      ) : null}
    </span>
  );
}
