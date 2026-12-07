"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CircleCheck,
  Copy,
  Eye,
  FileText,
  FlaskConical,
  Info,
  Loader2,
  Mail,
  PenLine,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { emailToHtml } from "@/lib/email";
import type { DraftView } from "@/lib/types";
import {
  cn,
  outreachStatusLabel,
  outreachStatusTone,
  relativeDate,
} from "@/lib/utils";

type TestResult = {
  mode: "smtp" | "sandbox" | "outbox";
  transport: string;
  previewUrl: string | null;
  messageId: string;
  to: string;
  subject: string;
  attachment: string | null;
  note: string;
};

export function ComposeClient({
  draft,
  matchScore,
  profileEmail,
  defaultRecipient,
  aiConfigured,
  smtpReady,
  resumeFileName,
}: {
  draft: DraftView;
  matchScore: number;
  profileEmail: string;
  defaultRecipient: string;
  aiConfigured: boolean;
  smtpReady: boolean;
  resumeFileName: string | null;
}) {
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [to, setTo] = useState(defaultRecipient || profileEmail);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [saving, setSaving] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [sending, setSending] = useState(false);
  const [model, setModel] = useState(draft.model);
  const [status, setStatus] = useState(draft.status);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [copied, setCopied] = useState(false);

  const personRef = { personId: draft.person.id, personSlug: draft.person.slug };
  const preview = useMemo(() => emailToHtml(body), [body]);
  const words = useMemo(() => body.split(/\s+/).filter(Boolean).length, [body]);
  const connection = draft.connectionSentence ?? "";

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function updateBody(next: string) {
    setBody(next);
    setDirty(true);
  }

  async function persist(notify = true) {
    setSaving(true);
    try {
      const response = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: draft.id, ...personRef, subject, body }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || "Could not save the draft.");
      setDirty(false);
      if (notify) toast.success("Draft saved.");
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the draft.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function rewrite() {
    if (dirty) {
      const saved = await persist(false);
      if (!saved) return;
    }
    setRewriting(true);
    try {
      const response = await fetch("/api/connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: draft.id, ...personRef, subject, body }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        sentence?: string;
        body?: string;
        model?: string;
        status?: string;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not rewrite the line.");
      }
      if (data.body) {
        setBody(data.body);
        setDirty(false);
      }
      setModel(data.model ?? model);
      if (data.status === "ai") {
        toast.success("Rewritten with a free model, grounded in the same facts.");
      } else {
        toast.info(
          aiConfigured
            ? "The model was unavailable, so the grounded template sentence was kept."
            : "No AI key configured. The deterministic, grounded sentence was kept.",
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not rewrite the line.");
    } finally {
      setRewriting(false);
    }
  }

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      setCopied(true);
      toast.success("Subject and body copied. Paste it into your own mail client.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Clipboard access was blocked.");
    }
  }

  async function sendTest() {
    if (!to.trim()) {
      toast.error("Add the inbox that should receive the test.");
      return;
    }
    if (dirty) {
      const saved = await persist(false);
      if (!saved) return;
    }
    setSending(true);
    setResult(null);
    try {
      const response = await fetch("/api/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId: draft.id,
          ...personRef,
          to: to.trim(),
          subject,
          body,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        detail?: string;
        mode?: TestResult["mode"];
        transport?: string;
        previewUrl?: string | null;
        messageId?: string;
        to?: string;
        subject?: string;
        attachment?: string | null;
        note?: string;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || data.detail || "The test send failed.");
      }
      setStatus("test_sent");
      setResult({
        mode: data.mode ?? "sandbox",
        transport: data.transport ?? "unknown",
        previewUrl: data.previewUrl ?? null,
        messageId: data.messageId ?? "",
        to: data.to ?? to,
        subject: data.subject ?? subject,
        attachment: data.attachment ?? null,
        note: data.note ?? "Test complete.",
      });
      toast.success(
        data.mode === "smtp" ? "Test email sent to your inbox." : "Test captured in the sandbox.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The test send failed.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)]">
      <div className="min-w-0 space-y-4">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/8 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <Badge variant={outreachStatusTone(status)}>
                {outreachStatusLabel(status)}
              </Badge>
              {dirty ? (
                <span className="flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-wider text-saffron">
                  <span className="h-1.5 w-1.5 rounded-full bg-saffron" /> unsaved
                </span>
              ) : (
                <span className="flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-wider text-ink/30">
                  <Check className="h-3 w-3" /> saved
                </span>
              )}
              <span className="hidden text-[10px] text-ink/30 sm:inline">
                {draft.editedByUser ? "human-edited · " : ""}
                {model && model !== "template" ? model : "template"}
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-ink/10 bg-cream/50 p-0.5">
              <button
                type="button"
                onClick={() => setTab("edit")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                  tab === "edit" ? "bg-[#fffdf7] text-ink shadow-sm" : "text-ink/45",
                )}
              >
                <PenLine className="h-3 w-3" /> Edit
              </button>
              <button
                type="button"
                onClick={() => setTab("preview")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                  tab === "preview" ? "bg-[#fffdf7] text-ink shadow-sm" : "text-ink/45",
                )}
              >
                <Eye className="h-3 w-3" /> Preview
              </button>
            </div>
          </div>

          {tab === "edit" ? (
            <div className="p-4 sm:p-5">
              <label className="block">
                <span className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-ink/60">
                  Subject
                  <span className="font-mono text-[9.5px] font-normal text-ink/30">
                    {subject.length}/180
                  </span>
                </span>
                <input
                  value={subject}
                  onChange={(event) => {
                    setSubject(event.target.value);
                    setDirty(true);
                  }}
                  maxLength={180}
                  className="h-11 w-full rounded-xl border border-ink/15 bg-[#fffdf7] px-3.5 text-[13.5px] font-medium text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/10"
                />
              </label>

              <label className="mt-4 block">
                <span className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-ink/60">
                  Body
                  <span className="font-mono text-[9.5px] font-normal text-ink/30">
                    {words} words · ~{Math.max(1, Math.round(words / 200))} min read
                  </span>
                </span>
                <textarea
                  value={body}
                  onChange={(event) => updateBody(event.target.value)}
                  spellCheck
                  className="min-h-[430px] w-full resize-y rounded-xl border border-ink/15 bg-[#fffdf7] px-4 py-3.5 text-[13.5px] leading-[1.72] text-ink/85 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/10"
                />
              </label>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => persist(true)}
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Save draft
                  </Button>
                  <Button variant="ghost" size="sm" onClick={copyAll}>
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-forest" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy email
                  </Button>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={rewrite}
                  disabled={rewriting || saving}
                  className="border-saffron/25 text-[#944011] hover:border-saffron/40 hover:text-saffron"
                >
                  {rewriting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5" />
                  )}
                  {aiConfigured ? "Rewrite connection with AI" : "Refresh template line"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="bg-cream/50 p-4 sm:p-6">
              <div className="mx-auto max-w-[600px] overflow-hidden rounded-xl border border-ink/10 bg-[#fffdf7] shadow-sm">
                <div className="border-b border-ink/8 px-4 py-3">
                  <div className="text-[10px] uppercase tracking-wider text-ink/30">From</div>
                  <div className="text-[12px] text-ink/65">
                    {profileEmail || "your inbox"} · test mode
                  </div>
                  <div className="mt-2 text-[10px] uppercase tracking-wider text-ink/30">
                    Subject
                  </div>
                  <div className="text-[13px] font-semibold text-ink">{subject}</div>
                </div>
                <iframe
                  title="Email preview"
                  srcDoc={preview}
                  className="h-[520px] w-full bg-[#f6f1e6]"
                  sandbox=""
                />
              </div>
              <p className="mt-3 text-center text-[10.5px] text-ink/40">
                This is exactly what lands in the test inbox. Links are not clickable inside the
                preview.
              </p>
            </div>
          )}
        </Card>

        {result ? (
          <Card className="border-forest/20 bg-forest/[0.035]">
            <CardBody>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest/10 text-forest">
                  <CircleCheck className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[13.5px] font-semibold text-ink">
                      Test captured · {result.mode}
                    </h3>
                    <Badge variant="forest">{result.transport}</Badge>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-ink/60">{result.note}</p>
                  <div className="mt-3 grid gap-1.5 text-[11px] text-ink/50 sm:grid-cols-2">
                    <span>
                      <span className="text-ink/35">To:</span> {result.to}
                    </span>
                    <span>
                      <span className="text-ink/35">Subject:</span> {result.subject}
                    </span>
                    <span>
                      <span className="text-ink/35">Attachment:</span>{" "}
                      {result.attachment ?? "none"}
                    </span>
                    <span className="truncate">
                      <span className="text-ink/35">Message:</span> {result.messageId}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {result.previewUrl ? (
                      <a
                        href={result.previewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-2 text-[11.5px] font-medium text-paper hover:bg-forest-soft"
                      >
                        Open the test message <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : null}
                    <Link
                      href="/outreach"
                      className="inline-flex items-center gap-1 rounded-lg border border-ink/12 px-3 py-2 text-[11.5px] font-medium text-ink/60 hover:border-ink/25 hover:text-ink"
                    >
                      Log it in outreach <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        ) : null}
      </div>

      <aside className="space-y-4">
        <Card>
          <CardBody>
            <div className="flex items-center gap-3">
              <Avatar name={draft.person.name} size="md" />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/people/${draft.person.slug}`}
                  className="block truncate font-serif text-[20px] leading-tight text-ink hover:text-saffron"
                >
                  {draft.person.name}
                </Link>
                <div className="truncate text-[11px] text-ink/45">
                  {draft.person.role} · {draft.person.startup.name}
                </div>
              </div>
              <div className="text-right">
                <div className="font-serif text-[24px] leading-none text-ink">{matchScore}</div>
                <div className="font-mono text-[8px] uppercase tracking-wider text-ink/30">
                  match
                </div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {Array.from(new Set(draft.person.startup.tags)).slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-ink/10 px-2 py-0.5 text-[9.5px] text-ink/45"
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-1.5 border-t border-ink/8 pt-2.5 text-[10px] text-ink/35">
              <ShieldCheck className="h-3 w-3 text-forest/60" />
              Intended recipient: {draft.person.name} (never auto-filled)
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-saffron" />
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink/60">
                Grounded facts
              </h3>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-ink/40">
              The facts the draft is allowed to use. If a sentence is not here, it should not be
              in the email.
            </p>
            <div className="mt-3 space-y-2">
              {draft.groundedFacts.map((fact) => (
                <div key={fact.label} className="rounded-lg border border-ink/8 px-2.5 py-2">
                  <div className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-ink/30">
                    {fact.label}
                  </div>
                  <div className="mt-0.5 break-words text-[10.5px] leading-relaxed text-ink/60">
                    {fact.value}
                  </div>
                </div>
              ))}
            </div>
            {connection ? (
              <div className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/35">
                <Info className="mt-0.5 h-3 w-3 shrink-0" />
                Rewriting replaces only the connection sentence after a validation check.
              </div>
            ) : null}
          </CardBody>
        </Card>

        <Card className="border-saffron/25">
          <CardBody>
            <div className="flex items-center gap-2">
              <FlaskConical className="h-3.5 w-3.5 text-saffron" />
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink/60">
                Send a test to yourself
              </h3>
            </div>

            <label className="mt-3 block">
              <span className="mb-1 block text-[10.5px] font-medium text-ink/50">
                Your inbox
              </span>
              <input
                type="email"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-lg border border-ink/15 bg-[#fffdf7] px-3 text-[12.5px] text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/10"
              />
            </label>

            <div className="mt-3 space-y-1.5">
              {[
                "Any inbox works. It is prefixed [TEST] and logged separately.",
                "Founder addresses from this profile are rejected with a 403.",
                "The target company's domain is blocked outright.",
              ].map((line) => (
                <div key={line} className="flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/45">
                  <Check className="mt-0.5 h-2.5 w-2.5 shrink-0 text-forest" />
                  {line}
                </div>
              ))}
            </div>

            <Button
              variant="saffron"
              size="md"
              onClick={sendTest}
              disabled={sending || saving}
              className="mt-4 w-full"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {sending ? "Sending test…" : "Send test email"}
            </Button>

            <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[9.5px] text-ink/35">
              <Mail className="h-3 w-3" />
              {smtpReady
                ? "Brevo SMTP configured · [TEST] subject prefix"
                : "No SMTP configured · Ethereal sandbox fallback"}
            </div>

            {resumeFileName ? (
              <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-ink/8 bg-cream/40 px-2.5 py-2 text-[10px] text-ink/45">
                <FileText className="h-3 w-3 shrink-0" />
                Attaches {resumeFileName} to the test.
              </div>
            ) : null}
          </CardBody>
        </Card>

        <div className="rounded-xl border border-ink/8 bg-cream/40 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-ink/50">
            <RefreshCw className="h-3 w-3" /> Draft updated {relativeDate(draft.updatedAt)}
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-ink/35">
            Test sending does not contact the founder. Move the draft to “Sent manually” only
            after you send it from your own mail client.
          </p>
        </div>
      </aside>
    </div>
  );
}
