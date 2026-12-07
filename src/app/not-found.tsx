import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grain flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
      <div className="pointer-events-none absolute inset-0 grid-paper opacity-50" />
      <div className="relative z-10 flex flex-col items-center">
        <Logo />
        <div className="eyebrow mt-10 text-saffron">404 · dead end</div>
        <h1 className="display mt-3 max-w-xl text-[52px] leading-[0.98] text-ink sm:text-[68px]">
          This founder is not in the graph.
        </h1>
        <p className="mt-4 max-w-md text-[14px] leading-relaxed text-ink/55">
          The page may have moved, or the slug does not match a record. Nothing was sent
          anywhere.
        </p>
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
          <Link href="/people" className={buttonStyles({ size: "md" })}>
            Browse matches <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/"
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
