import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
  invert = false,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
  invert?: boolean;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? (
        <div
          className={cn(
            "eyebrow mb-3 flex items-center gap-2",
            align === "center" && "justify-center",
            invert ? "text-marigold" : "text-saffron",
          )}
        >
          <span className="h-1 w-1 rounded-full bg-current" />
          {eyebrow}
        </div>
      ) : null}
      <h2
        className={cn(
          "display text-[36px] leading-[1.02] sm:text-[46px]",
          invert ? "text-paper" : "text-ink",
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-4 text-[15px] leading-relaxed",
            invert ? "text-paper/65" : "text-ink/60",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
