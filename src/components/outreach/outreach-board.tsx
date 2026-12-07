"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Eye,
  Loader2,
  Mail,
  PenLine,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { DraftView } from "@/lib/types";
import {
  cn,
  outreachStatusLabel,
  outreachStatusTone,
  relativeDate,
} from "@/lib/utils";

const statuses = [
  { value: "draft", label: "Drafts" },
  { value: "test_sent", label: "Tested" },
  { value: "sent_manually", label: "Sent" },
  { value: "replied", label: "Replied" },
  { value: "no_reply", label: "No reply" },
  { value: "archived", label: "Archived" },
];

const transitions = [
  { value: "test_sent", label: "Test sent" },
  { value: "sent_manually", label: "Sent manually" },
  { value: "replied", label: "Replied" },
  { value: "no_reply", label: "No reply" },
  { value: "archived", label: "Archived" },
  { value: "draft", label: "Back to draft" },
];

export function OutreachBoard({ initial }: { initial: DraftView[] }) {
  const [drafts, setDrafts] = useState(initial);
  const [filter, setFilter] = useState("all");
  const [updating, setUpdating] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: drafts.length };
    for (const draft of drafts) {
      map[draft.status] = (map[draft.status] ?? 0) + 1;
    }
    return map;
  }, [drafts]);

  const filtered = useMemo(
    () => (filter === "all" ? drafts : drafts.filter((draft) => draft.status === filter)),
    [drafts, filter],
  );

  async function updateStatus(draft: DraftView, status: string) {
    if (!status || status === draft.status) return;
    setUpdating(draft.id);
    const previous = drafts;
    setDrafts((current) =>
      current.map((item) => (item.id === draft.id ? { ...item, status } : item)),
    );
    try {
      const response = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: draft.id, status }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || "Could not update.");
      toast.success(`${draft.person.name} → ${outreachStatusLabel(status)}.`);
    } catch (error) {
      setDrafts(previous);
      toast.error(error instanceof Error ? error.message : "Could not update.");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors",
            filter === "all"
              ? "border-forest bg-forest text-paper"
              : "border-ink/12 bg-[#fffdf7] text-ink/50 hover:border-ink/25 hover:text-ink",
          )}
        >
          All <span className="ml-1 font-mono text-[9px] opacity-60">{counts.all ?? 0}</span>
        </button>
        {statuses.map((status) => (
          <button
            key={status.value}
            type="button"
            onClick={() => setFilter(status.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors",
              filter === status.value
                ? "border-forest bg-forest text-paper"
                : "border-ink/12 bg-[#fffdf7] text-ink/50 hover:border-ink/25 hover:text-ink",
            )}
          >
            {status.label}{" "}
            <span className="ml-1 font-mono text-[9px] opacity-60">
              {counts[status.value] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="surface overflow-hidden rounded-2xl">
          <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_150px_110px_110px] gap-3 border-b border-ink/8 bg-cream/40 px-4 py-2.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-ink/35 lg:grid">
            <span>Founder</span>
            <span>Subject</span>
            <span>Status</span>
            <span>Updated</span>
            <span className="text-right">Actions</span>
          </div>
          <div className="divide-y divide-ink/8">
            {filtered.map((draft) => (
              <div
                key={draft.id}
                className="grid gap-3 px-4 py-3.5 transition-colors hover:bg-ink/[0.015] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_150px_110px_110px] lg:items-center"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={draft.person.name} size="sm" />
                  <div className="min-w-0">
                    <Link
                      href={`/people/${draft.person.slug}`}
                      className="block truncate text-[13px] font-semibold text-ink hover:text-saffron"
                    >
                      {draft.person.name}
                    </Link>
                    <div className="truncate text-[10.5px] text-ink/40">
                      {draft.person.startup.name} · {draft.person.role}
                    </div>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="truncate text-[11.5px] text-ink/60">{draft.subject}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[9.5px] text-ink/30">
                    {draft.groundedFacts.length} grounded facts
                    {draft.editedByUser ? " · edited" : ""}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={outreachStatusTone(draft.status)}>
                    {outreachStatusLabel(draft.status)}
                  </Badge>
                  <div className="relative">
                    {updating === draft.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-ink/30" />
                    ) : (
                      <select
                        value=""
                        onChange={(event) => updateStatus(draft, event.target.value)}
                        aria-label={`Update ${draft.person.name} status`}
                        className="h-7 max-w-[92px] rounded-md border border-ink/10 bg-[#fffdf7] px-1.5 text-[9.5px] text-ink/45 focus:border-forest focus:outline-none"
                      >
                        <option value="">Update…</option>
                        {transitions
                          .filter((transition) => transition.value !== draft.status)
                          .map((transition) => (
                            <option key={transition.value} value={transition.value}>
                              {transition.label}
                            </option>
                          ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="text-[10px] text-ink/35">
                  {relativeDate(draft.updatedAt)}
                  {draft.testPreviewUrl ? (
                    <a
                      href={draft.testPreviewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 flex items-center gap-1 text-forest hover:text-saffron"
                    >
                      <Eye className="h-2.5 w-2.5" /> test preview
                    </a>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5 lg:justify-end">
                  <Link
                    href={`/people/${draft.person.slug}`}
                    className="rounded-md border border-ink/10 p-1.5 text-ink/40 hover:border-ink/25 hover:text-ink"
                    aria-label={`View ${draft.person.name}`}
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/people/${draft.person.slug}/compose`}
                    className="inline-flex items-center gap-1 rounded-md bg-forest px-2 py-1.5 text-[10.5px] font-medium text-paper hover:bg-forest-soft"
                  >
                    <PenLine className="h-3 w-3" /> Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="surface flex flex-col items-center rounded-2xl px-6 py-14 text-center">
          {filter === "all" ? (
            <>
              <Mail className="h-6 w-6 text-ink/20" />
              <h3 className="mt-3 font-serif text-2xl text-ink">No drafts yet</h3>
              <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-ink/45">
                Open a founder, review the one grounded line, then save a draft. It will appear
                here and in your outreach log.
              </p>
              <Link
                href="/people"
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-forest px-4 py-2 text-[12px] font-medium text-paper hover:bg-forest-soft"
              >
                Find a founder <Send className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <Mail className="h-6 w-6 text-ink/20" />
              <h3 className="mt-3 font-serif text-2xl text-ink">
                Nothing in {outreachStatusLabel(filter).toLowerCase()}
              </h3>
              <p className="mt-1.5 text-[12.5px] text-ink/45">
                Change the filter or move a draft into this stage.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
