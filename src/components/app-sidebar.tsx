"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Database,
  LayoutDashboard,
  Menu,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/people", label: "Matches", icon: Sparkles },
  { href: "/profile", label: "Your profile", icon: UserRound },
  { href: "/outreach", label: "Outreach", icon: Send },
  { href: "/data-health", label: "Data health", icon: Database },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

function SidebarContent({
  userName,
  userHeadline,
  isDemo,
  onNavigate,
}: {
  userName: string;
  userHeadline: string;
  isDemo: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-7 pt-6">
        <Link href="/" onClick={onNavigate}>
          <Logo inverted />
        </Link>
        {onNavigate ? (
          <button
            onClick={onNavigate}
            className="rounded-lg p-2 text-paper/60 hover:bg-paper/10 hover:text-paper lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="px-5">
        <div className="flex items-center gap-2 rounded-xl border border-paper/10 bg-paper/[0.045] px-3 py-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-marigold/15 font-mono text-[10px] font-semibold text-marigold">
            {initials(userName || "CS")}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-semibold text-paper">
              {userName || "Your workspace"}
            </div>
            <div className="truncate text-[10.5px] text-paper/40">
              {userHeadline || "Add your CV to begin"}
            </div>
          </div>
          {isDemo ? (
            <span className="rounded-full border border-marigold/25 bg-marigold/10 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider text-marigold">
              demo
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-8 px-3">
        <div className="px-3 pb-2 font-mono text-[9px] uppercase tracking-[0.18em] text-paper/30">
          Workspace
        </div>
        <nav className="space-y-0.5">
          {nav.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors",
                  active
                    ? "bg-paper/[0.09] font-semibold text-paper"
                    : "text-paper/55 hover:bg-paper/[0.05] hover:text-paper/90",
                )}
              >
                <span
                  className={cn(
                    "absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-marigold transition-opacity",
                    active ? "opacity-100" : "opacity-0",
                  )}
                />
                <Icon
                  className={cn(
                    "h-[17px] w-[17px]",
                    active ? "text-marigold" : "text-paper/40 group-hover:text-paper/70",
                  )}
                  strokeWidth={1.8}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto space-y-3 p-4">
        <div className="rounded-xl border border-paper/10 bg-paper/[0.035] p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-marigold">
            <ShieldCheck className="h-3.5 w-3.5" />
            Test-only sending
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-paper/40">
            Founder addresses are blocked at the API layer. Only your own inbox can receive a
            test.
          </p>
          <Link
            href="/settings"
            onClick={onNavigate}
            className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-paper/65 hover:text-paper"
          >
            Review the guard <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="flex items-center justify-between px-1 text-[9.5px] text-paper/25">
          <span className="font-mono uppercase tracking-[0.16em]">Coldstart v1.0</span>
          <span>₹0 stack</span>
        </div>
      </div>
    </div>
  );
}

export function AppSidebar({
  userName,
  userHeadline,
  isDemo,
}: {
  userName: string;
  userHeadline: string;
  isDemo: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-ink/10 bg-paper/95 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard">
          <Logo compact />
        </Link>
        <div className="flex items-center gap-2">
          <span className="font-serif text-xl text-ink">Coldstart</span>
          <button
            onClick={() => setOpen(true)}
            className="ml-1 rounded-lg border border-ink/10 p-2 text-ink/70"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <aside className="grain relative hidden min-h-screen overflow-hidden bg-forest lg:block">
        <div className="pointer-events-none absolute inset-0 dot-grid opacity-[0.18]" />
        <div className="pointer-events-none absolute -left-20 top-1/3 h-64 w-64 rounded-full bg-sage/10 blur-3xl" />
        <div className="relative z-10 h-full min-h-screen">
          <SidebarContent
            userName={userName}
            userHeadline={userHeadline}
            isDemo={isDemo}
          />
        </div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-forest/60 backdrop-blur-sm"
            aria-label="Close menu overlay"
            onClick={() => setOpen(false)}
          />
          <div className="grain absolute inset-y-0 left-0 w-[290px] bg-forest shadow-2xl">
            <div className="relative z-10 h-full">
              <SidebarContent
                userName={userName}
                userHeadline={userHeadline}
                isDemo={isDemo}
                onNavigate={() => setOpen(false)}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
