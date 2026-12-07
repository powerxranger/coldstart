import { confidenceLabel, confidencePercent, cn } from "@/lib/utils";

const tones: Record<string, { dot: string; className: string }> = {
  verified: { dot: "bg-forest", className: "bg-forest/8 text-forest border-forest/15" },
  mx_valid: { dot: "bg-sage", className: "bg-sage/15 text-[#345443] border-sage/40" },
  guessed: { dot: "bg-marigold", className: "bg-marigold/15 text-[#7a5310] border-marigold/30" },
  risky: { dot: "bg-saffron", className: "bg-saffron/10 text-[#944011] border-saffron/20" },
  invalid: { dot: "bg-clay", className: "bg-clay/10 text-clay border-clay/20" },
  unknown: { dot: "bg-ink/30", className: "bg-ink/5 text-ink/60 border-ink/10" },
};

export function ConfidenceBadge({
  status,
  confidence,
  showPercent = true,
  className,
}: {
  status: string;
  confidence?: number;
  showPercent?: boolean;
  className?: string;
}) {
  const tone = tones[status] ?? tones.unknown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
        tone.className,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />
      {confidenceLabel(status)}
      {showPercent && confidence !== undefined ? (
        <span className="font-mono text-[10px] opacity-70">{confidencePercent(confidence)}</span>
      ) : null}
    </span>
  );
}
