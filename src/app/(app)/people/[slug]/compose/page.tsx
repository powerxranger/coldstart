import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ComposeClient } from "@/components/compose/compose-client";
import { PageHeader } from "@/components/ui/page-header";
import { isAiConfigured } from "@/lib/ai";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureDraftForPerson } from "@/lib/drafts";
import { smtpConfigured } from "@/lib/smtp";
import { toDraftView } from "@/lib/serialize";
import { firstName } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ComposePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getSessionUser();
  if (!user) return null;
  const { slug } = await params;

  const person = await prisma.person.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!person) notFound();

  const result = await ensureDraftForPerson(user.id, slug).catch((error) => {
    console.error("Could not prepare draft", error);
    return null;
  });
  if (!result) notFound();

  const { draft, match } = result;
  // Demo visitors type their own inbox. The owner's workspace gets a default.
  const testRecipient = user.isDemo
    ? ""
    : process.env.TEST_RECIPIENT?.trim() || user.email || "";

  return (
    <div>
      <div className="mb-6">
        <Link
          href={`/people/${slug}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink/50 transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {draft.person.name}
        </Link>
      </div>

      <PageHeader
        eyebrow="Compose · one grounded sentence"
        title={`Write to ${firstName(draft.person.name)}.`}
        description={`${draft.person.role} at ${draft.person.startup.name}. The subject, proof and ask are template-built. AI can only touch the connection line, and you can edit every word before a test send.`}
      />

      <ComposeClient
        draft={toDraftView(draft)}
        matchScore={match.score}
        profileEmail={user.email ?? ""}
        defaultRecipient={testRecipient}
        aiConfigured={isAiConfigured()}
        smtpReady={smtpConfigured()}
        resumeFileName={user.resumeFileName}
      />
    </div>
  );
}
