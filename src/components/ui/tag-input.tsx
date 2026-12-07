"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function TagInput({
  value,
  onChange,
  placeholder,
  className,
  max = 24,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  className?: string;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  function commit() {
    const pieces = draft
      .split(",")
      .map((piece) => piece.trim())
      .filter(Boolean);
    if (!pieces.length) {
      setDraft("");
      return;
    }
    const next = Array.from(new Set([...value, ...pieces])).slice(0, max);
    onChange(next);
    setDraft("");
  }

  return (
    <div
      className={cn(
        "flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-ink/15 bg-[#fffdf7] px-2.5 py-2 transition-colors focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/10",
        className,
      )}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-cream/70 py-1 pl-2.5 pr-1.5 text-[11px] text-ink/65"
        >
          {tag}
          <button
            type="button"
            onClick={() => onChange(value.filter((item) => item !== tag))}
            className="rounded-full p-0.5 text-ink/30 transition-colors hover:bg-ink/10 hover:text-ink"
            aria-label={`Remove ${tag}`}
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            commit();
          } else if (event.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        placeholder={value.length ? "Add another…" : placeholder}
        className="min-w-[120px] flex-1 bg-transparent py-0.5 text-[12.5px] text-ink outline-none placeholder:text-ink/30"
      />
    </div>
  );
}
