"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export function SessionBootstrap() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const response = await fetch("/api/session", { method: "POST" });
        const data = (await response.json()) as { ok?: boolean; error?: string; detail?: string };
        if (!response.ok || !data.ok) {
          throw new Error(data.error || data.detail || "Could not create a workspace.");
        }
        if (active) router.refresh();
      } catch (caught) {
        if (active) {
          setError(caught instanceof Error ? caught.message : "Could not create a workspace.");
        }
      }
    }
    void boot();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="grain flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
      <div className="relative z-10 flex flex-col items-center">
        <Logo />
        {!error ? (
          <>
            <div className="mt-8 flex items-center gap-2 text-sm text-ink/55">
              <Loader2 className="h-4 w-4 animate-spin" />
              Preparing your workspace
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-ink/40">
              Creating a private, cookie-scoped session. No login, no password, no email yet.
            </p>
          </>
        ) : (
          <div className="surface mt-8 max-w-lg rounded-2xl p-6 text-left">
            <div className="eyebrow text-clay">Workspace error</div>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">{error}</p>
            <p className="mt-4 text-xs leading-relaxed text-ink/50">
              Locally, run the setup commands below, then refresh. On Vercel, check that the
              database schema has been pushed.
            </p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-forest p-4 text-[11px] leading-relaxed text-paper/80">
              <code>npm run db:push{"\n"}npm run db:seed{"\n"}npm run dev</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
