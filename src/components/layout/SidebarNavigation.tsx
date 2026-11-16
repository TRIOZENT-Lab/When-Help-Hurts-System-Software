"use client";

import { Award, Compass, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ParticipantProfile } from "@/components/shared/ParticipantProfile";
import { cn } from "@/utils/cn";

const ITEMS = [
  { href: "/quest", label: "Quest dashboard", icon: Compass },
  { href: "/achievements", label: "Achievements", icon: Award },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

export function SidebarNavigation() {
  const path = usePathname();
  return (
    <aside className="hidden w-60 shrink-0 lg:block">
      <div className="sticky top-20 space-y-4">
        <ParticipantProfile />
        <nav aria-label="Participant sections" className="panel-flat p-2">
          {ITEMS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition", path === href ? "bg-ink-600 text-fg" : "text-fg-muted hover:bg-ink-700 hover:text-fg")}>
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </Link>
          ))}
        </nav>
      </div>
    </aside>
  );
}
