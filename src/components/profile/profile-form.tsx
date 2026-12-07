"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  CircleAlert,
  ClipboardPaste,
  FileText,
  FolderGit2,
  GraduationCap,
  Link2,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Upload,
  UserRound,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { TagInput } from "@/components/ui/tag-input";
import { mergeProfile } from "@/lib/cv";
import { demoProfile } from "@/lib/demo-profile";
import { profileCompleteness } from "@/lib/profile";
import type { ProfileData } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ProfileForm({
  initial,
  initialRawText,
  initialResumeName,
  aiConfigured,
  isDemo,
}: {
  initial: ProfileData;
  initialRawText: string;
  initialResumeName: string | null;
  aiConfigured: boolean;
  isDemo: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ProfileData>(() => cloneProfile(initial));
  const [snapshot, setSnapshot] = useState(() => JSON.stringify(initial));
  const [rawText, setRawText] = useState(initialRawText);
  const [resumeName, setResumeName] = useState(initialResumeName);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const firstSave = !initial.name.trim();
  const dirty = JSON.stringify(form) !== snapshot;
  const completeness = useMemo(() => profileCompleteness(form), [form]);

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function setField<K extends keyof ProfileData>(key: K, value: ProfileData[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function setLink(key: string, value: string) {
    setForm((previous) => ({
      ...previous,
      links: { ...previous.links, [key]: value },
    }));
  }

  function setAnswer(key: string, value: string) {
    setForm((previous) => ({
      ...previous,
      answers: { ...previous.answers, [key]: value },
    }));
  }

  function updateExperience(index: number, patch: Partial<ProfileData["experiences"][number]>) {
    setForm((previous) => ({
      ...previous,
      experiences: previous.experiences.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
  }

  function updateProject(index: number, patch: Partial<ProfileData["projects"][number]>) {
    setForm((previous) => ({
      ...previous,
      projects: previous.projects.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
  }

  async function readFile(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Please upload a file smaller than 5 MB.");
      return;
    }
    setUploading(true);
    setUploadNote(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        profile?: Partial<ProfileData>;
        rawText?: string;
        pages?: number | null;
        aiExtracted?: boolean;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not read that CV.");
      }
      const merged = mergeProfile(form, data.profile ?? null) as ProfileData;
      setForm(merged);
      if (data.rawText) setRawText(data.rawText);
      setResumeName(file.name);
      setUploadNote(
        `${data.pages ? `${data.pages} page${data.pages > 1 ? "s" : ""} read · ` : ""}${
          data.aiExtracted ? "structured by AI" : "structured by the offline heuristic"
        } · review every field before saving`,
      );
      toast.success("CV read. Check the extracted fields, then save.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read that CV.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function readPasted() {
    if (rawText.trim().length < 40) {
      toast.error("Paste a little more text so the parser has something to work with.");
      return;
    }
    await readFile(
      new File([rawText], "pasted-cv.txt", { type: "text/plain" }),
    );
  }

  function loadDemo() {
    if (
      dirty &&
      !window.confirm(
        "Replace the current form with Krish's demo profile? Unsaved changes will be lost.",
      )
    ) {
      return;
    }
    setForm(cloneProfile(demoProfile));
    setResumeName(null);
    setUploadNote("Demo profile loaded. Save to re-rank the graph against these facts.");
    toast.info("Demo profile loaded. Save when you are ready.");
  }

  async function save() {
    if (!form.name.trim()) {
      toast.error("Add your name before saving.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        matches?: number;
      };
      if (!response.ok || !data.ok) throw new Error(data.error || "Could not save the profile.");
      setSnapshot(JSON.stringify(form));
      toast.success(
        `Profile saved. Re-ranked ${data.matches ?? "all"} founders against your facts.`,
      );
      if (firstSave) {
        router.push("/people");
      } else {
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,0.78fr)]"
    >
      <div className="min-w-0 space-y-5">
        <div className="surface-strong overflow-hidden rounded-2xl">
          <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div>
              <div className="eyebrow text-saffron">Start here</div>
              <h2 className="mt-1 font-serif text-[28px] leading-tight text-ink">
                Read my CV
              </h2>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink/55">
                PDF, DOCX, TXT or MD. Coldstart extracts the facts and leaves them editable.
                Nothing is sent anywhere except the optional model call.
              </p>

              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  const file = event.dataTransfer.files?.[0];
                  if (file) void readFile(file);
                }}
                className={cn(
                  "mt-4 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors",
                  dragging
                    ? "border-saffron bg-saffron/[0.06]"
                    : "border-ink/15 bg-cream/35 hover:border-ink/30",
                )}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void readFile(file);
                  }}
                />
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-forest/8 text-forest">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                </div>
                <p className="mt-2.5 text-[12.5px] font-medium text-ink/70">
                  {uploading ? "Reading your CV…" : "Drop a file here"}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={uploading}
                    className="rounded-lg bg-forest px-3 py-1.5 text-[11px] font-medium text-paper hover:bg-forest-soft disabled:opacity-50"
                  >
                    Choose file
                  </button>
                  <button
                    type="button"
                    onClick={() => setPasteOpen((value) => !value)}
                    className="inline-flex items-center gap-1 rounded-lg border border-ink/12 px-3 py-1.5 text-[11px] font-medium text-ink/60 hover:border-ink/25 hover:text-ink"
                  >
                    <ClipboardPaste className="h-3 w-3" /> Paste text
                  </button>
                </div>
                <p className="mt-2 text-[9.5px] text-ink/30">Max 5 MB · stored only in your workspace</p>
              </div>

              {resumeName ? (
                <div className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-forest/15 bg-forest/[0.04] px-2.5 py-2 text-[10.5px] text-ink/55">
                  <FileText className="h-3 w-3 shrink-0 text-forest" />
                  <span className="truncate">{resumeName}</span>
                  <span className="ml-auto shrink-0 text-ink/30">attached to tests</span>
                </div>
              ) : null}

              {uploadNote ? (
                <p className="mt-2 text-[10px] leading-relaxed text-ink/40">{uploadNote}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-3">
              {pasteOpen ? (
                <div className="flex flex-1 flex-col">
                  <Label htmlFor="cv-paste" hint="Plain text is enough">
                    Paste CV text
                  </Label>
                  <textarea
                    id="cv-paste"
                    value={rawText}
                    onChange={(event) => setRawText(event.target.value)}
                    placeholder="Paste the text from your CV here…"
                    className="min-h-[150px] flex-1 resize-y rounded-xl border border-ink/15 bg-[#fffdf7] px-3 py-2.5 text-[12px] leading-relaxed text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/10"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-2 self-start"
                    onClick={readPasted}
                    disabled={uploading}
                  >
                    <Wand2 className="h-3.5 w-3.5" /> Read pasted CV
                  </Button>
                </div>
              ) : (
                <div className="rounded-xl border border-ink/10 bg-[#fffdf7] p-4">
                  <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/40">
                    <Sparkles className="h-3.5 w-3.5 text-saffron" />
                    What gets extracted
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    {[
                      "Name, headline, location and links",
                      "Education, schools and campus ties",
                      "Roles, projects, bullet-level proof",
                      "Skills, interests and languages",
                    ].map((item) => (
                      <div key={item} className="flex items-start gap-1.5 text-[11px] text-ink/50">
                        <Check className="mt-0.5 h-3 w-3 shrink-0 text-forest" />
                        {item}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 border-t border-ink/8 pt-2.5 text-[9.5px] text-ink/30">
                    {aiConfigured ? (
                      <>
                        <BadgeCheck className="h-3 w-3 text-forest" /> AI extraction is on;
                        heuristic fallback always available
                      </>
                    ) : (
                      <>
                        <CircleAlert className="h-3 w-3 text-saffron" /> No AI key: offline
                        heuristic extraction
                      </>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={loadDemo}
                className="flex items-center justify-between gap-3 rounded-xl border border-ink/10 bg-cream/40 px-3.5 py-3 text-left transition-colors hover:border-ink/25 hover:bg-cream/70"
              >
                <span className="flex items-center gap-2 text-[11.5px] font-medium text-ink/60">
                  <UserRound className="h-3.5 w-3.5" />
                  {isDemo ? "Reset the demo profile" : "Prefill with Krish's demo profile"}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-ink/30" />
              </button>
            </div>
          </div>
        </div>

        <SectionCard
          number="01"
          icon={<UserRound className="h-4 w-4" />}
          title="Identity"
          description="How the draft introduces you, and where a test email can land."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                placeholder="Krish Aggarwal"
              />
            </div>
            <div>
              <Label htmlFor="email" hint="For test sends">
                Your email
              </Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) => setField("email", event.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="headline" hint="One line">
                Headline
              </Label>
              <Input
                id="headline"
                value={form.headline}
                onChange={(event) => setField("headline", event.target.value)}
                placeholder="Full-stack + AI engineer · DTU IT '26"
              />
            </div>
            <div>
              <Label htmlFor="location">Current city</Label>
              <Input
                id="location"
                value={form.location}
                onChange={(event) => setField("location", event.target.value)}
                placeholder="Delhi, India"
              />
            </div>
            <div>
              <Label htmlFor="hometown">Hometown</Label>
              <Input
                id="hometown"
                value={form.hometown}
                onChange={(event) => setField("hometown", event.target.value)}
                placeholder="Delhi"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="summary" hint={`${form.summary.length}/1200`}>
                Summary
              </Label>
              <Textarea
                id="summary"
                value={form.summary}
                onChange={(event) => setField("summary", event.target.value)}
                maxLength={1200}
                placeholder="What you build, what you have shipped, and the kind of role you want."
                className="min-h-24"
              />
            </div>
          </div>

          <div className="mt-4 border-t border-ink/8 pt-4">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/35">
              <Link2 className="h-3 w-3" /> Links in the signature
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {["portfolio", "linkedin", "github"].map((key) => (
                <div key={key}>
                  <Label htmlFor={`link-${key}`} className="capitalize">
                    {key}
                  </Label>
                  <Input
                    id={`link-${key}`}
                    value={form.links[key] ?? ""}
                    onChange={(event) => setLink(key, event.target.value)}
                    placeholder={`https://${key}.com/…`}
                    className="text-[12px]"
                  />
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard
          number="02"
          icon={<GraduationCap className="h-4 w-4" />}
          title="Education and campus"
          description="A shared campus is the strongest tie in the ranker, so make it explicit."
        >
          <Label hint="Enter to add">Education</Label>
          <TagInput
            value={form.education}
            onChange={(value) => setField("education", value)}
            placeholder="Delhi Technological University (DTU) · B.Tech IT · 2022–2026"
            max={6}
          />
          <Label className="mt-3" hint="Optional shorthand">
            Campus keys
          </Label>
          <TagInput
            value={form.schools}
            onChange={(value) => setField("schools", value)}
            placeholder="DTU, IIT Delhi, BITS Pilani…"
            max={6}
          />
          <p className="mt-2 text-[10px] leading-relaxed text-ink/35">
            A campus key is what triggers a “same campus” reason. DTU, IITs, BITS, IIIT-H and
            IIMs are recognised from both fields.
          </p>
        </SectionCard>

        <SectionCard
          number="03"
          icon={<BriefcaseBusiness className="h-4 w-4" />}
          title="Experience and proof"
          description="One concrete bullet is worth more than a paragraph of adjectives. The first bullet becomes the email's proof point."
        >
          <div className="space-y-3">
            {form.experiences.map((experience, index) => (
              <div key={index} className="rounded-xl border border-ink/10 bg-[#fffdf7] p-3.5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">
                    Experience {String(index + 1).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setField(
                        "experiences",
                        form.experiences.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                    className="rounded-md p-1 text-ink/25 hover:bg-clay/5 hover:text-clay"
                    aria-label="Remove experience"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Company</Label>
                    <Input
                      value={experience.company}
                      onChange={(event) =>
                        updateExperience(index, { company: event.target.value })
                      }
                      placeholder="Researchspace"
                    />
                  </div>
                  <div>
                    <Label>Role</Label>
                    <Input
                      value={experience.role}
                      onChange={(event) => updateExperience(index, { role: event.target.value })}
                      placeholder="Software Engineering Intern"
                    />
                  </div>
                  <div>
                    <Label>Period</Label>
                    <Input
                      value={experience.period ?? ""}
                      onChange={(event) =>
                        updateExperience(index, { period: event.target.value })
                      }
                      placeholder="May 2026 – Aug 2026"
                    />
                  </div>
                  <div>
                    <Label>Location</Label>
                    <Input
                      value={experience.location ?? ""}
                      onChange={(event) =>
                        updateExperience(index, { location: event.target.value })
                      }
                      placeholder="Bengaluru (Remote)"
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <Label hint="One per line · the first is used in the email">
                    Bullets
                  </Label>
                  <textarea
                    value={(experience.bullets ?? []).join("\n")}
                    onChange={(event) =>
                      updateExperience(index, {
                        bullets: event.target.value.split("\n"),
                      })
                    }
                    placeholder={"Built citation features for a 200M+ paper search platform.\nImproved Precision@10 by 25%."}
                    className="min-h-20 w-full resize-y rounded-xl border border-ink/15 bg-[#fffdf7] px-3 py-2.5 text-[12px] leading-relaxed text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/10"
                  />
                </div>
              </div>
            ))}
          </div>
          <AddButton
            label="Add experience"
            onClick={() =>
              setField("experiences", [
                ...form.experiences,
                { company: "", role: "", period: "", location: "", bullets: [] },
              ])
            }
          />
        </SectionCard>

        <SectionCard
          number="04"
          icon={<FolderGit2 className="h-4 w-4" />}
          title="Projects"
          description="Public proof you can link to. The ranker reads these, and the draft can use the first one."
        >
          <div className="space-y-3">
            {form.projects.map((project, index) => (
              <div key={index} className="rounded-xl border border-ink/10 bg-[#fffdf7] p-3.5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">
                    Project {String(index + 1).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setField(
                        "projects",
                        form.projects.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                    className="rounded-md p-1 text-ink/25 hover:bg-clay/5 hover:text-clay"
                    aria-label="Remove project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Name</Label>
                    <Input
                      value={project.name}
                      onChange={(event) => updateProject(index, { name: event.target.value })}
                      placeholder="Roamly AI"
                    />
                  </div>
                  <div>
                    <Label>Link</Label>
                    <Input
                      value={project.link ?? ""}
                      onChange={(event) => updateProject(index, { link: event.target.value })}
                      placeholder="https://…"
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <Label>Description</Label>
                  <Textarea
                    value={project.description ?? ""}
                    onChange={(event) =>
                      updateProject(index, { description: event.target.value })
                    }
                    placeholder="What it does, what you built, and one outcome."
                    className="min-h-16"
                  />
                </div>
                <div className="mt-3">
                  <Label hint="Enter to add">Stack</Label>
                  <TagInput
                    value={project.stack ?? []}
                    onChange={(value) => updateProject(index, { stack: value })}
                    placeholder="LangGraph, FastAPI, React…"
                    max={12}
                  />
                </div>
              </div>
            ))}
          </div>
          <AddButton
            label="Add project"
            onClick={() =>
              setField("projects", [
                ...form.projects,
                { name: "", description: "", link: "", stack: [] },
              ])
            }
          />
        </SectionCard>

        <SectionCard
          number="05"
          icon={<Target className="h-4 w-4" />}
          title="Skills, interests and targeting"
          description="These drive the skill-overlap, sector and city signals. Be specific, not exhaustive."
        >
          <div className="grid gap-4">
            <div>
              <Label hint="Enter to add">Skills</Label>
              <TagInput
                value={form.skills}
                onChange={(value) => setField("skills", value)}
                placeholder="Python, TypeScript, RAG, LangGraph…"
              />
            </div>
            <div>
              <Label hint="Enter to add">Interests</Label>
              <TagInput
                value={form.interests}
                onChange={(value) => setField("interests", value)}
                placeholder="AI products, developer tools, fintech…"
              />
            </div>
            <div>
              <Label hint="Enter to add">Languages</Label>
              <TagInput
                value={form.languages}
                onChange={(value) => setField("languages", value)}
                placeholder="English, Hindi…"
                max={10}
              />
            </div>
            <div className="grid gap-4 border-t border-ink/8 pt-4 sm:grid-cols-2">
              <div>
                <Label hint="Enter to add">Target roles</Label>
                <TagInput
                  value={form.targetRoles}
                  onChange={(value) => setField("targetRoles", value)}
                  placeholder="Founding engineer…"
                  max={10}
                />
              </div>
              <div>
                <Label hint="Enter to add">Target sectors</Label>
                <TagInput
                  value={form.targetSectors}
                  onChange={(value) => setField("targetSectors", value)}
                  placeholder="AI, SaaS, Fintech…"
                  max={10}
                />
              </div>
              <div>
                <Label hint="Enter to add">Target cities</Label>
                <TagInput
                  value={form.targetCities}
                  onChange={(value) => setField("targetCities", value)}
                  placeholder="Delhi NCR, Bengaluru…"
                  max={10}
                />
              </div>
              <div>
                <Label hint="Enter to add">Target stages</Label>
                <TagInput
                  value={form.targetStages}
                  onChange={(value) => setField("targetStages", value)}
                  placeholder="Seed, Series A…"
                  max={10}
                />
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          number="06"
          icon={<Sparkles className="h-4 w-4" />}
          title="Two questions the email answers"
          description="Optional, but these keep the draft honest about what you actually want."
        >
          <div className="grid gap-4">
            <div>
              <Label htmlFor="lookingFor">What are you looking for?</Label>
              <Textarea
                id="lookingFor"
                value={form.answers.lookingFor ?? ""}
                onChange={(event) => setAnswer("lookingFor", event.target.value)}
                placeholder="A founding-engineer role where I own the product surface and the model layer."
                className="min-h-20"
              />
            </div>
            <div>
              <Label htmlFor="helpWith">What can you help with?</Label>
              <Textarea
                id="helpWith"
                value={form.answers.helpWith ?? ""}
                onChange={(event) => setAnswer("helpWith", event.target.value)}
                placeholder="RAG pipelines, agent workflows, fast 0→1 web apps."
                className="min-h-20"
              />
            </div>
          </div>
        </SectionCard>

        <div className="flex flex-col gap-3 rounded-2xl border border-ink/10 bg-cream/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-relaxed text-ink/45">
            Saving recomputes all matches and keeps your existing drafts. Nothing is emailed.
          </p>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-[12px] font-medium text-ink/50 hover:text-ink"
            >
              Cancel
            </Link>
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> Save profile
            </Button>
          </div>
        </div>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <Card>
          <CardBody>
            <div className="flex items-center justify-between">
              <div>
                <div className="eyebrow text-saffron">Profile strength</div>
                <div className="mt-1 font-serif text-[34px] leading-none text-ink">
                  {completeness.percent}%
                </div>
              </div>
              <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-ink/5">
                <span className="font-mono text-[11px] font-medium text-ink/60">
                  {completeness.checks.filter((check) => check.done).length}/
                  {completeness.checks.length}
                </span>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/8">
              <div
                className="h-full rounded-full bg-forest transition-all"
                style={{ width: `${completeness.percent}%` }}
              />
            </div>
            <div className="mt-4 space-y-2">
              {completeness.checks.map((check) => (
                <div key={check.key} className="flex items-start gap-2">
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                      check.done
                        ? "border-forest/25 bg-forest/10 text-forest"
                        : "border-ink/15 text-transparent",
                    )}
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <div>
                    <div
                      className={cn(
                        "text-[11.5px] leading-snug",
                        check.done ? "text-ink/40 line-through" : "text-ink/70",
                      )}
                    >
                      {check.label}
                    </div>
                    {!check.done ? (
                      <div className="mt-0.5 text-[9.5px] leading-snug text-ink/30">
                        {check.hint}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            <Button type="submit" loading={saving} className="mt-4 w-full">
              <Save className="h-4 w-4" /> Save changes
            </Button>
            {dirty ? (
              <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-wider text-saffron">
                unsaved changes
              </p>
            ) : (
              <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-wider text-ink/25">
                all changes saved
              </p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/40">
              <Target className="h-3.5 w-3.5" /> What the ranker reads
            </div>
            <div className="mt-3 space-y-2.5">
              {[
                ["Campus", "Your education + campus keys", "30"],
                ["Sector", "Interests + target sectors", "14"],
                ["Skills", "Skills, projects, experience", "12"],
                ["City", "Target cities + location", "8"],
                ["Proof", "First experience bullet", "email"],
              ].map(([label, hint, value]) => (
                <div key={label} className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11.5px] font-medium text-ink/65">{label}</div>
                    <div className="text-[9.5px] text-ink/30">{hint}</div>
                  </div>
                  <span className="shrink-0 rounded bg-ink/[0.035] px-1.5 py-0.5 font-mono text-[9px] text-ink/40">
                    +{value}
                  </span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <div className="rounded-xl border border-forest/15 bg-forest/[0.035] px-3.5 py-3.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-forest">
            <ShieldCheck className="h-3.5 w-3.5" /> Private by default
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-ink/45">
            Your profile lives in a cookie-scoped workspace. There is no login, no public
            profile and no founder is emailed. Your CV is attached only to tests you send
            yourself.
          </p>
        </div>

        {isDemo ? (
          <div className="rounded-xl border border-marigold/30 bg-marigold/15 px-3.5 py-3.5">
            <div className="text-[10.5px] font-semibold text-[#8a5b0c]">You are editing a copy</div>
            <p className="mt-1 text-[10px] leading-relaxed text-ink/50">
              This demo workspace is private to your browser. Saving here will not change the
              original demo for anyone else.
            </p>
          </div>
        ) : null}
      </aside>
    </form>
  );
}

function SectionCard({
  number,
  icon,
  title,
  description,
  children,
}: {
  number: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardBody>
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest/8 text-forest">
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[9px] tracking-[0.14em] text-ink/25">
                {number}
              </span>
              <h2 className="font-serif text-[23px] leading-tight text-ink">{title}</h2>
            </div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink/45">{description}</p>
          </div>
        </div>
        {children}
      </CardBody>
    </Card>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-ink/20 px-3 py-2 text-[11.5px] font-medium text-ink/55 transition-colors hover:border-forest/35 hover:text-forest"
    >
      <Plus className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

function cloneProfile(profile: ProfileData): ProfileData {
  return {
    ...profile,
    links: { ...profile.links },
    education: [...profile.education],
    experiences: profile.experiences.map((experience) => ({
      ...experience,
      bullets: [...(experience.bullets ?? [])],
    })),
    projects: profile.projects.map((project) => ({
      ...project,
      stack: [...(project.stack ?? [])],
    })),
    skills: [...profile.skills],
    interests: [...profile.interests],
    languages: [...profile.languages],
    schools: [...profile.schools],
    answers: { ...profile.answers },
    targetRoles: [...profile.targetRoles],
    targetSectors: [...profile.targetSectors],
    targetCities: [...profile.targetCities],
    targetStages: [...profile.targetStages],
  };
}
