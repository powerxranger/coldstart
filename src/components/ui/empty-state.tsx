import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "surface flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-forest/8 text-forest">
          {icon}
        </div>
      ) : null}
      <h3 className="font-serif text-2xl text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/55">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
