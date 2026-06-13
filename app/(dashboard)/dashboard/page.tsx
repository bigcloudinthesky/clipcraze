export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Header } from "@/components/dashboard/header";
import { formatCurrency, formatNumber, getCategoryLabel } from "@/lib/utils";
import { TrendingUp, Film, Wallet, Users, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id;

  const [user, activeCampaigns, recentClips, topCampaigns] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, username: true, availableBalance: true, pendingBalance: true, lifetimeEarned: true, level: true, xp: true, isApproved: true },
    }),
    prisma.clipSubmission.findMany({
      where: { userId, campaign: { status: "ACTIVE" } },
      include: { campaign: { select: { id: true, title: true, type: true, baseCpm: true, status: true, category: true } } },
      distinct: ["campaignId"],
      take: 5,
    }),
    prisma.clipSubmission.findMany({
      where: { userId },
      include: { campaign: { select: { title: true } }, socialAccount: { select: { platform: true, handle: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.campaign.findMany({
      where: { status: "ACTIVE", isPublic: true },
      orderBy: { totalBudget: "desc" },
      take: 4,
      select: { id: true, title: true, brandName: true, category: true, type: true, baseCpm: true, bountyPerView: true, totalBudget: true, spentBudget: true, platforms: true, _count: { select: { clipSubmissions: true } } },
    }),
  ]);

  const totalViews = recentClips.reduce((s, c) => s + Number(c.currentViews), 0);

  return (
    <div>
      <Header title={`Good ${getGreeting()}, ${user?.username || user?.name?.split(" ")[0]}`} subtitle="Manage your campaigns" />

      <div className="p-6 space-y-6">
        {/* Approval banner */}
        {!user?.isApproved && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex items-center gap-3">
            <span className="text-yellow-400 text-lg">⏳</span>
            <div>
              <p className="text-sm font-semibold text-yellow-300">Account Pending Approval</p>
              <p className="text-xs text-yellow-400/70 mt-0.5">Connect your social accounts and wait for admin approval to join campaigns.</p>
            </div>
            <Link href="/accounts" className="ml-auto btn-primary text-xs">Connect Accounts</Link>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Available", value: formatCurrency(user?.availableBalance ?? 0), icon: Wallet, color: "text-green-400" },
            { label: "Pending", value: formatCurrency(user?.pendingBalance ?? 0), icon: TrendingUp, color: "text-yellow-400" },
            { label: "Lifetime Earned", value: formatCurrency(user?.lifetimeEarned ?? 0), icon: Wallet, color: "text-brand-400" },
            { label: "Total Views", value: formatNumber(totalViews), icon: Film, color: "text-blue-400" },
          ].map((stat) => (
            <div key={stat.label} className="stat-card">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-dark-muted">{stat.label}</span>
                <stat.icon size={16} className={stat.color} />
              </div>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Active campaigns */}
          <div className="lg:col-span-2 card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-white">Your Active Campaigns</h2>
              <Link href="/campaigns" className="text-xs text-brand-400 flex items-center gap-1 hover:text-brand-300">
                View all <ChevronRight size={12}/>
              </Link>
            </div>
            {activeCampaigns.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-dark-muted text-sm mb-3">No active campaigns yet</p>
                <Link href="/campaigns" className="btn-primary text-sm">
                  <Plus size={14}/> Browse Campaigns
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {activeCampaigns.map((c) => (
                  <Link key={c.campaignId} href={`/campaigns/${c.campaignId}`}
                    className="flex items-center justify-between p-3 bg-dark-surface2 rounded-xl hover:border-brand-500/30 border border-transparent transition-colors">
                    <div>
                      <p className="text-sm font-semibold text-white">{c.campaign.title}</p>
                      <p className="text-xs text-dark-muted mt-0.5">{getCategoryLabel(c.campaign.category)} • {c.campaign.type}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-brand-400">{c.campaign.baseCpm ? `$${c.campaign.baseCpm}/1K` : "Bounty"}</p>
                      <span className="text-[10px] bg-green-500/15 text-green-400 px-2 py-0.5 rounded-full">● Active</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick stats + level */}
          <div className="space-y-4">
            <div className="card p-5">
              <h3 className="font-bold text-white mb-4">Your Level</h3>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-brand-500/20 flex items-center justify-center">
                  <span className="font-display text-brand-400 text-xl">{user?.level ?? 1}</span>
                </div>
                <div>
                  <p className="font-semibold text-white">{getLevelName(user?.level ?? 1)}</p>
                  <p className="text-xs text-dark-muted">{user?.xp ?? 0} XP</p>
                </div>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${Math.min(((user?.xp ?? 0) / getNextLevelXP(user?.level ?? 1)) * 100, 100)}%` }}/>
              </div>
              <p className="text-xs text-dark-muted mt-2">{user?.xp ?? 0} / {getNextLevelXP(user?.level ?? 1)} XP to next level</p>
            </div>

            <div className="card p-5">
              <h3 className="font-bold text-white mb-3">Quick Links</h3>
              <div className="space-y-2">
                <Link href="/campaigns" className="flex items-center gap-2 text-sm text-dark-muted hover:text-white transition-colors p-2 hover:bg-dark-surface2 rounded-lg">
                  <TrendingUp size={14} className="text-brand-400"/> Browse campaigns
                </Link>
                <Link href="/accounts" className="flex items-center gap-2 text-sm text-dark-muted hover:text-white transition-colors p-2 hover:bg-dark-surface2 rounded-lg">
                  <Users size={14} className="text-brand-400"/> Connect accounts
                </Link>
                <Link href="/wallet" className="flex items-center gap-2 text-sm text-dark-muted hover:text-white transition-colors p-2 hover:bg-dark-surface2 rounded-lg">
                  <Wallet size={14} className="text-brand-400"/> Request payout
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Discover campaigns */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-white">Discover Campaigns</h2>
            <Link href="/campaigns" className="text-xs text-brand-400 flex items-center gap-1">Browse all <ChevronRight size={12}/></Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {topCampaigns.map((camp) => (
              <Link key={camp.id} href={`/campaigns/${camp.id}`}
                className="card p-4 hover:border-brand-500/40 transition-colors block">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs bg-dark-surface2 text-dark-muted px-2 py-0.5 rounded-full">{getCategoryLabel(camp.category)}</span>
                  <span className="text-[10px] text-green-400 bg-green-500/10 px-2 py-0.5 rounded-full">● Live</span>
                </div>
                <h3 className="font-bold text-white text-sm mb-1">{camp.title}</h3>
                <p className="text-xs text-dark-muted mb-3">{camp.brandName}</p>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] text-dark-muted">Budget</p>
                    <p className="text-base font-bold text-brand-400">${camp.totalBudget.toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-dark-muted">Rate</p>
                    <p className="text-sm font-bold">{camp.baseCpm ? `$${camp.baseCpm}/1K` : "Bounty"}</p>
                  </div>
                </div>
                <div className="progress-bar mt-3">
                  <div className="progress-fill" style={{ width: `${Math.min((camp.spentBudget / camp.totalBudget) * 100, 100)}%` }}/>
                </div>
                <p className="text-[10px] text-dark-muted mt-1.5">{camp._count.clipSubmissions} clippers joined</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

function getLevelName(level: number) {
  return ["", "Bronze", "Silver", "Gold", "Platinum", "Diamond"][Math.min(level, 5)] ?? "Diamond";
}

function getNextLevelXP(level: number) {
  return [1200, 3000, 6000, 12000, 20000][Math.min(level - 1, 4)] ?? 20000;
}
