export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Header } from "@/components/dashboard/header";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PayoutForm } from "@/components/dashboard/payout-form";

export default async function WalletPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id;

  const [user, payouts] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { availableBalance: true, pendingBalance: true, lifetimeEarned: true },
    }),
    prisma.payoutRequest.findMany({
      where: { userId }, orderBy: { createdAt: "desc" }, take: 20,
    }),
  ]);

  const statusColor: Record<string, string> = {
    PENDING: "bg-yellow-500/15 text-yellow-400",
    PROCESSING: "bg-brand-500/15 text-brand-400",
    PAID: "bg-green-500/15 text-green-400",
    REJECTED: "bg-red-500/15 text-red-400",
  };

  return (
    <div>
      <Header title="Wallet" subtitle="Manage your earnings and payouts" />
      <div className="p-6 space-y-6">

        {/* Balance cards */}
        <div className="grid grid-cols-3 gap-4">
          <div className="stat-card border-green-500/20">
            <p className="text-xs text-dark-muted mb-2">Available</p>
            <p className="text-2xl font-bold text-green-400">{formatCurrency(user?.availableBalance ?? 0)}</p>
          </div>
          <div className="stat-card border-yellow-500/20">
            <p className="text-xs text-dark-muted mb-2">Pending</p>
            <p className="text-2xl font-bold text-yellow-400">{formatCurrency(user?.pendingBalance ?? 0)}</p>
          </div>
          <div className="stat-card border-brand-500/20">
            <p className="text-xs text-dark-muted mb-2">Lifetime Earned</p>
            <p className="text-2xl font-bold text-brand-400">{formatCurrency(user?.lifetimeEarned ?? 0)}</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Request payout */}
          <div className="card p-5">
            <h2 className="font-bold text-white mb-1">Request Payout</h2>
            <p className="text-xs text-dark-muted mb-5">Minimum $10 • Processed in 2–3 business days</p>
            <PayoutForm available={user?.availableBalance ?? 0} />
          </div>

          {/* Payout history */}
          <div className="card p-5">
            <h2 className="font-bold text-white mb-4">Payout History</h2>
            {payouts.length === 0 ? (
              <p className="text-sm text-dark-muted text-center py-8">No payouts yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {payouts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-dark-surface2 rounded-xl">
                    <div>
                      <p className="text-sm font-semibold text-white">{formatCurrency(p.amount)}</p>
                      <p className="text-xs text-dark-muted">{p.method} • {formatDate(p.createdAt)}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-full font-semibold ${statusColor[p.status]}`}>{p.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
