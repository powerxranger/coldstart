import type { ReactNode } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SessionBootstrap } from "@/components/session-bootstrap";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) return <SessionBootstrap />;

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[268px_minmax(0,1fr)]">
      <AppSidebar
        userName={user.name ?? ""}
        userHeadline={user.headline ?? ""}
        isDemo={user.isDemo}
      />
      <main className="min-w-0 pt-16 lg:pt-0">
        <div className="mx-auto w-full max-w-[1220px] px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
          {children}
        </div>
      </main>
    </div>
  );
}
