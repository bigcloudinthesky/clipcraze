export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { Header } from "@/components/dashboard/header";
import { formatCurrency, formatNumber } from "@/lib/utils";
import Link from "next/link";

export default async function AdminPage() {
  const [campaigns, users, clips, payouts] = await Promise.all([
    prisma.campaign.aggregate({ _count:true, _sum:{ totalBudget:true, spentBudget:true } }),
    prisma.user.aggregate({ _count:true, where:{ role:"CLIPPER" } }),
    prisma.clipSubmission.groupBy({ by:["status"], _count:true }),
    prisma.payoutRequest.aggregate({ _count:true, _sum:{ amount:true }, where:{ status:"PENDING" } }),
  ]);

  const clipStats = Object.fromEntries(clips.map(c=>[c.status, c._count]));
  const platformRevenue = (campaigns._sum.spentBudget ?? 0) * 0.3;

  const stats = [
    { label:"Total Campaigns", value: campaigns._count, color:"text-brand-400" },
    { label:"Total Clippers",  value: users._count,    color:"text-white" },
    { label:"Pending Clips",   value: clipStats.PENDING ?? 0, color:"text-yellow-400" },
    { label:"Pending Payouts", value: formatCurrency(payouts._sum.amount ?? 0), color:"text-green-400" },
    { label:"Total Budget",    value: formatCurrency(campaigns._sum.totalBudget ?? 0), color:"text-white" },
    { label:"Platform Revenue (30%)", value: formatCurrency(platformRevenue), color:"text-brand-400" },
  ];

  const recentClips = await prisma.clipSubmission.findMany({
    where:{ status:"PENDING" }, take:8, orderBy:{ createdAt:"desc" },
    include:{ user:{select:{username:true,image:true}}, campaign:{select:{title:true}} },
  });

  const pendingUsers = await prisma.user.findMany({
    where:{ isApproved:false, role:"CLIPPER" }, take:8, orderBy:{ createdAt:"desc" },
    select:{ id:true, username:true, name:true, email:true, image:true, createdAt:true },
  });

  return (
    <div>
      <Header title="Admin Panel" subtitle="ClipCraze platform overview" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.map(s=>(
            <div key={s.label} className="stat-card">
              <p className="text-xs text-dark-muted mb-2">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Pending clips */}
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-dark-border flex justify-between items-center">
              <h2 className="font-bold text-white">Pending Clips ({clipStats.PENDING ?? 0})</h2>
              <Link href="/admin/clips" className="text-xs text-brand-400 hover:text-brand-300">Review all →</Link>
            </div>
            <div className="divide-y divide-dark-border">
              {recentClips.map(clip=>(
                <div key={clip.id} className="p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {clip.user.image
                      ? <img src={clip.user.image} className="w-7 h-7 rounded-full" alt=""/>
                      : <div className="w-7 h-7 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-bold">{clip.user.username?.[0]?.toUpperCase()}</div>
                    }
                    <div>
                      <p className="text-xs font-semibold text-white">{clip.user.username}</p>
                      <p className="text-[10px] text-dark-muted">{clip.campaign.title}</p>
                    </div>
                  </div>
                  <a href={clip.videoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-400 hover:underline shrink-0">View →</a>
                </div>
              ))}
              {recentClips.length === 0 && <div className="text-center py-6 text-dark-muted text-sm">No pending clips</div>}
            </div>
          </div>

          {/* Pending user approvals */}
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-dark-border flex justify-between items-center">
              <h2 className="font-bold text-white">Pending Approvals ({pendingUsers.length})</h2>
              <Link href="/admin/users?filter=pending" className="text-xs text-brand-400 hover:text-brand-300">View all →</Link>
            </div>
            <div className="divide-y divide-dark-border">
              {pendingUsers.map(u=>(
                <div key={u.id} className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {u.image
                      ? <img src={u.image} className="w-7 h-7 rounded-full" alt=""/>
                      : <div className="w-7 h-7 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-bold">{(u.username||u.name||"?")?.[0]?.toUpperCase()}</div>
                    }
                    <div>
                      <p className="text-xs font-semibold text-white">{u.username || u.name}</p>
                      <p className="text-[10px] text-dark-muted">{u.email}</p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-yellow-500/15 text-yellow-400 border border-yellow-500/30 px-2 py-0.5 rounded-full">Pending</span>
                </div>
              ))}
              {pendingUsers.length === 0 && <div className="text-center py-6 text-dark-muted text-sm">No pending approvals</div>}
            </div>
          </div>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { href:"/admin/campaigns/new", label:"Create Campaign", color:"bg-brand-500" },
            { href:"/admin/clips",         label:"Review Clips",    color:"bg-yellow-500" },
            { href:"/admin/payouts",       label:"Process Payouts", color:"bg-green-500" },
            { href:"/admin/users",         label:"Manage Users",    color:"bg-purple-500" },
          ].map(l=>(
            <Link key={l.href} href={l.href}
              className={`${l.color}/20 border border-${l.color}/30 rounded-xl p-4 text-sm font-semibold text-white hover:opacity-80 transition-opacity text-center`}>
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
