import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProfileForm } from "@/components/profile/profile-form";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button";
import { isAiConfigured } from "@/lib/ai";
import { getSessionUser } from "@/lib/auth";
import { profileFromUser } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) return null;
  const profile = profileFromUser(user);

  return (
    <div>
      <PageHeader
        eyebrow="Your profile · the only input"
        title="The facts the email is allowed to use."
        description="Upload a CV once, review what Coldstart extracted, then save. Every ranking reason and every generated sentence is tied back to this page."
        actions={
          <Link
            href="/people"
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            See my matches <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
      <ProfileForm
        initial={profile}
        initialRawText={user.rawCvText ?? ""}
        initialResumeName={user.resumeFileName}
        aiConfigured={isAiConfigured()}
        isDemo={user.isDemo}
      />
    </div>
  );
}
