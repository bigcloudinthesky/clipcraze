export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Header } from "@/components/dashboard/header";
import { ConnectAccountForm } from "@/components/dashboard/connect-account-form";

export default async function AccountsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id;
  const accounts = await prisma.socialAccount.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });

  const statusStyle: Record<string, string> = {
    PENDING:  "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30",
    VERIFIED: "bg-green-500/15  text-green-400  border border-green-500/30",
    REJECTED: "bg-red-500/15    text-red-400    border border-red-500/30",
  };

  return (
    <div>
      <Header title="Accounts" subtitle="Manage your connected social accounts" />
      <div className="p-6 space-y-6">
        <div className="grid lg:grid-cols-2 gap-6">

          {/* Connect form */}
          <div className="card p-5">
            <h2 className="font-bold text-white mb-1">Connect Social Account</h2>
            <p className="text-xs text-dark-muted mb-5">
              Add code <span className="font-mono bg-dark-surface2 px-2 py-0.5 rounded text-brand-400">craze2026</span> to your bio, then submit your handle below.
            </p>
            <ConnectAccountForm />
          </div>

          {/* How it works */}
          <div className="card p-5">
            <h2 className="font-bold text-white mb-4">How Verification Works</h2>
            <div className="space-y-3">
              {[
                { n:"1", t:"Add code to your bio", d:'Place "craze2026" anywhere in your bio on the selected platform.' },
                { n:"2", t:"Submit your handle",   d:"Enter your @username in the form on the left." },
                { n:"3", t:"API verification",     d:"Our system checks your bio via platform API (within 1 hour)." },
                { n:"4", t:"Admin approval",       d:"Admin reviews: 100+ followers, 50K+ views, Tier 1 audience." },
              ].map(s => (
                <div key={s.n} className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{s.n}</div>
                  <div>
                    <p className="text-sm font-semibold text-white">{s.t}</p>
                    <p className="text-xs text-dark-muted mt-0.5">{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Accounts list */}
        <div className="card overflow-hidden">
          <div className="p-5 border-b border-dark-border">
            <h2 className="font-bold text-white">Connected Accounts ({accounts.length})</h2>
          </div>
          {accounts.length === 0 ? (
            <div className="text-center py-12 text-dark-muted text-sm">No accounts connected yet.</div>
          ) : (
            <div className="divide-y divide-dark-border">
              {accounts.map(acc => (
                <div key={acc.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-dark-surface2 flex items-center justify-center text-xs font-bold text-brand-400 border border-dark-border">
                      {acc.platform.slice(0,2)}
                    </div>
                    <div>
                      <p className="font-semibold text-white text-sm">@{acc.handle}</p>
                      <p className="text-xs text-dark-muted">{acc.platform} • {acc.followers.toLocaleString()} followers • {Number(acc.totalViews).toLocaleString()} views</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {acc.status === "PENDING" && (
                      <p className="text-xs text-dark-muted hidden sm:block">Add <span className="font-mono text-brand-400">craze2026</span> to bio</p>
                    )}
                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-semibold ${statusStyle[acc.status]}`}>{acc.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
