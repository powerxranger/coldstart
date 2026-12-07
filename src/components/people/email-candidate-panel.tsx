"use client";

import { useState } from "react";
import { Check, Copy, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { ConfidenceBadge } from "@/components/ui/confidence-badge";
import { Button } from "@/components/ui/button";
import type { EmailCandidateView } from "@/lib/types";
import { confidencePercent, relativeDate } from "@/lib/utils";

export function EmailCandidatePanel({
  personId,
  initial,
  providerAvailable,
  companyDomain,
}: {
  personId: string;
  initial: EmailCandidateView[];
  providerAvailable: boolean;
  companyDomain: string;
}) {
  const [candidates, setCandidates] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [useProvider, setUseProvider] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function recheck() {
    setLoading(true);
    try {
      const response = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personId, provider: useProvider }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        candidates?: EmailCandidateView[];
        error?: string;
        providerUsed?: boolean;
      };
      if (!response.ok || !data.ok) throw new Error(data.error || "Verification failed.");
      setCandidates(data.candidates ?? []);
      toast.success(
        data.providerUsed
          ? "Provider check complete for the top candidate."
          : "Domain MX records re-checked. No inbox was contacted.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  }

  async function copy(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(address);
      toast.success("Address copied. It is still a guess, not a verified inbox.");
      setTimeout(() => setCopied(null), 1800);
    } catch {
      toast.error("Could not copy on this browser.");
    }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow text-saffron">Email guesswork</div>
          <h3 className="mt-1 font-serif text-[22px] leading-tight text-ink">
            Labelled, never assumed
          </h3>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={recheck}
          disabled={loading}
          className="shrink-0"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Re-check
        </Button>
      </div>

      <p className="mt-2 text-[11.5px] leading-relaxed text-ink/50">
        Generated from <span className="font-mono text-ink/70">@{companyDomain}</span> patterns
        and checked against public DNS. MX only proves the domain accepts mail, not that this
        person owns the inbox.
      </p>

      <div className="mt-4 space-y-2">
        {candidates.length ? (
          candidates.slice(0, 3).map((candidate, index) => (
            <div
              key={candidate.id}
              className={`rounded-xl border p-3 ${
                index === 0
                  ? "border-forest/20 bg-forest/[0.035]"
                  : "border-ink/10 bg-[#fffdf7]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-ink/35">
                      {candidate.pattern}
                    </span>
                    {index === 0 ? (
                      <span className="rounded bg-marigold/25 px-1 py-0.5 font-mono text-[8px] uppercase tracking-wider text-[#6b4a0f]">
                        best guess
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 truncate font-mono text-[12.5px] text-ink/80">
                    {candidate.address}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copy(candidate.address)}
                  className="rounded-md p-1.5 text-ink/30 hover:bg-ink/5 hover:text-ink"
                  aria-label={`Copy ${candidate.address}`}
                >
                  {copied === candidate.address ? (
                    <Check className="h-3.5 w-3.5 text-forest" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <ConfidenceBadge
                  status={candidate.status}
                  confidence={candidate.confidence}
                />
                <span className="text-[9.5px] text-ink/30">
                  {candidate.checkedAt ? relativeDate(candidate.checkedAt) : "not checked"}
                </span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/8">
                <div
                  className={`h-full rounded-full ${
                    candidate.status === "invalid"
                      ? "bg-clay"
                      : candidate.status === "verified"
                        ? "bg-forest"
                        : "bg-saffron/70"
                  }`}
                  style={{ width: confidencePercent(candidate.confidence) }}
                />
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-xl border border-ink/10 px-3 py-4 text-[11.5px] text-ink/45">
            No pattern candidates stored for this person yet.
          </p>
        )}
      </div>

      {providerAvailable ? (
        <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-ink/8 bg-cream/40 px-3 py-2">
          <input
            type="checkbox"
            checked={useProvider}
            onChange={(event) => setUseProvider(event.target.checked)}
            className="mt-0.5 accent-[#df632b]"
          />
          <span className="text-[10.5px] leading-relaxed text-ink/55">
            Also run the top candidate through MillionVerifier. Uses one paid credit; the free
            path is DNS-only.
          </span>
        </label>
      ) : null}

      <div className="mt-3 flex items-start gap-2 rounded-lg border border-clay/15 bg-clay/[0.045] px-3 py-2.5">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-clay" />
        <p className="text-[10.5px] leading-relaxed text-ink/55">
          Coldstart never sends to a founder in this build. The test-send route rejects these
          addresses and the company domain server-side.
        </p>
      </div>
    </div>
  );
}
