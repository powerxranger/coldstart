"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grain flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
      <div className="relative z-10 flex max-w-lg flex-col items-center">
        <Logo />
        <div className="eyebrow mt-10 text-clay">Something broke</div>
        <h1 className="display mt-3 text-[44px] leading-[1.02] text-ink">
          The workspace hit a snag.
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-ink/55">
          {error.message || "An unexpected error occurred."} No founder email was sent. Test
          mode only sends to your own inbox.
        </p>
        <div className="mt-6 flex gap-2">
          <Button onClick={reset}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-xl border border-ink/15 px-4 text-[13px] font-medium text-ink/65 hover:border-ink/30 hover:text-ink"
          >
            Go home
          </Link>
        </div>
        {error.digest ? (
          <p className="mt-4 font-mono text-[9px] text-ink/25">digest {error.digest}</p>
        ) : null}
      </div>
    </div>
  );
}
