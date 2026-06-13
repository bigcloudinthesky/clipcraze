"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard, Target, Film, Wallet, Users,
  Link as LinkIcon, Trophy, Settings, Bug, Zap,
  ShieldCheck, ChevronDown, ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const clipperLinks = [
  { href: "/dashboard",   label: "Dashboard",   icon: LayoutDashboard },
  { href: "/campaigns",   label: "Campaigns",   icon: Target },
  { href: "/clips",       label: "Clips",       icon: Film },
  { href: "/wallet",      label: "Wallet",      icon: Wallet },
  { href: "/teams",       label: "Teams",       icon: Users },
  { href: "/accounts",    label: "Accounts",    icon: LinkIcon },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

const adminLinks = [
  { href: "/admin",              label: "Overview",    icon: ShieldCheck },
  { href: "/admin/campaigns/new", label: "New Campaign", icon: Target },
  { href: "/admin/clips",        label: "Review Clips", icon: Film },
  { href: "/admin/payouts",      label: "Payouts",     icon: Wallet },
  { href: "/admin/users",        label: "Users",       icon: Users },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "ADMIN";
  const [adminOpen, setAdminOpen] = useState(pathname.startsWith("/admin"));

  return (
    <aside className="w-56 h-screen sticky top-0 bg-dark-bg border-r border-dark-border flex flex-col overflow-y-auto shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 h-16 border-b border-dark-border shrink-0">
        <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
          <span className="font-display text-white text-sm tracking-widest">CC</span>
        </div>
        <span className="font-display text-lg tracking-[.2em] text-white">CLIPCRAZE</span>
      </div>

      <div className="flex-1 px-3 py-4 space-y-1">
        <p className="text-[10px] uppercase tracking-[2px] text-dark-dim font-bold px-3 mb-2">General</p>
        {clipperLinks.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn("sidebar-link", pathname === href && "active")}
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}

        <Link href="/settings" className={cn("sidebar-link", pathname === "/settings" && "active")}>
          <Settings size={16} />Settings
        </Link>

        {isAdmin && (
          <div className="pt-4">
            <button
              onClick={() => setAdminOpen(!adminOpen)}
              className="flex items-center justify-between w-full px-3 py-1.5 text-[10px] uppercase tracking-[2px] text-brand-400 font-bold hover:text-brand-300"
            >
              Admin Panel
              {adminOpen ? <ChevronUp size={12}/> : <ChevronDown size={12}/>}
            </button>
            {adminOpen && (
              <div className="mt-1 space-y-1">
                {adminLinks.map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} className={cn("sidebar-link", pathname === href && "active")}>
                    <Icon size={16}/>{label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* User + feedback */}
      <div className="border-t border-dark-border px-3 py-3 space-y-1">
        <a href="mailto:clipcrazeguard@gmail.com" className="sidebar-link text-xs">
          <Bug size={14}/> Report Bug
        </a>
        <div className="flex items-center gap-2.5 px-3 py-2 mt-1 rounded-xl bg-dark-surface2">
          {session?.user?.image
            ? <img src={session.user.image} className="w-7 h-7 rounded-full" alt="" />
            : <div className="w-7 h-7 rounded-full bg-brand-500/30 flex items-center justify-center text-brand-400 text-xs font-bold">
                {session?.user?.name?.[0]?.toUpperCase() ?? "?"}
              </div>
          }
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-white truncate">{(session?.user as any)?.username || session?.user?.name}</p>
            <p className="text-[10px] text-dark-muted truncate">{session?.user?.email}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
