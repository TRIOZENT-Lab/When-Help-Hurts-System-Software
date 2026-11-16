import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { SidebarNavigation } from "./SidebarNavigation";
import { TopNavigation } from "./TopNavigation";

export function MainLayout({ children, sidebar, wide }: { children: ReactNode; sidebar?: boolean; wide?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      <TopNavigation />
      <main className={cn("mx-auto w-full flex-1 px-4 py-8 sm:px-6", wide ? "max-w-7xl" : "max-w-6xl", sidebar && "flex gap-8")}>
        {sidebar && <SidebarNavigation />}
        <div className="min-w-0 flex-1">{children}</div>
      </main>
      <footer className="border-t border-line bg-ink-900/60">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm text-fg-muted sm:grid-cols-3 sm:px-6">
          <div>
            <p className="font-semibold text-fg">AI Developer Quest</p>
            <p className="mt-1">A research prototype studying how people work with AI coding assistants.</p>
          </div>
          <div>
            <p className="font-semibold text-fg">Study information</p>
            <p className="mt-1">Principal researcher: [name placeholder]<br />Contact: [researcher email placeholder]</p>
          </div>
          <div>
            <p className="font-semibold text-fg">Privacy</p>
            <p className="mt-1">Participation is voluntary. <Link href="/onboarding" className="text-brand hover:underline">Read the privacy summary</Link>. All results shown here are demonstration data.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
