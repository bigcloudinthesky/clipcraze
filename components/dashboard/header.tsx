"use client";
import { Bell, Search } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";
import { formatCurrency } from "@/lib/utils";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  const { data: session } = useSession();
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="h-16 border-b border-dark-border flex items-center justify-between px-6 bg-dark-bg sticky top-0 z-50">
      <div>
        <h1 className="text-lg font-bold text-white">{title}</h1>
        {subtitle && <p className="text-xs text-dark-muted">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Balance chip */}
        <div className="hidden sm:flex items-center gap-2 bg-dark-surface border border-dark-border rounded-xl px-3 py-1.5">
          <span className="text-xs text-dark-muted">Balance</span>
          <span className="text-sm font-bold text-brand-400">$0.00</span>
        </div>

        {/* Notifications */}
        <button
          onClick={() => setNotifOpen(!notifOpen)}
          className="relative w-9 h-9 rounded-xl bg-dark-surface border border-dark-border flex items-center justify-center text-dark-muted hover:text-white transition-colors"
        >
          <Bell size={16}/>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500"/>
        </button>

        {/* Avatar */}
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          title="Sign out"
        >
          {session?.user?.image
            ? <img src={session.user.image} className="w-8 h-8 rounded-full border border-dark-border" alt=""/>
            : <div className="w-8 h-8 rounded-full bg-brand-500/30 flex items-center justify-center text-brand-400 text-sm font-bold border border-brand-500/30">
                {session?.user?.name?.[0]?.toUpperCase() ?? "?"}
              </div>
          }
        </button>
      </div>
    </header>
  );
}
