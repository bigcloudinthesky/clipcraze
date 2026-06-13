export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Header } from "@/components/dashboard/header";
import { CreateTeamForm } from "@/components/dashboard/create-team-form";
import { formatCurrency } from "@/lib/utils";
import { Copy } from "lucide-react";

export default async function TeamsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id;

  const team = await prisma.team.findUnique({
    where: { captainId: userId },
    include: {
      members: {
        include: { user: { select: { username: true, name: true, image: true, lifetimeEarned: true, createdAt: true } } },
      },
    },
  });

  const referralLink = team
    ? `${process.env.NEXT_PUBLIC_APP_URL}/login?ref=${team.referralCode}`
    : null;

  return (
    <div>
      <Header title="Teams" subtitle="Create a team and earn commissions" />
      <div className="p-6 space-y-6">
        {!team ? (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card p-5">
              <h2 className="font-bold text-white mb-1">Create Your Team</h2>
              <p className="text-xs text-dark-muted mb-5">Share your referral link. When new clippers sign up and earn, you get a commission cut from their payout.</p>
              <CreateTeamForm />
            </div>
            <div className="card p-5">
              <h2 className="font-bold text-white mb-4">How Teams Work</h2>
              <div className="space-y-3">
                {[
                  { t:"Choose commission rate", d:"Set 5% or 10%. This comes from your referred clippers' earnings." },
                  { t:"Share referral link",    d:"Send your unique link. They must sign up within 7 days." },
                  { t:"Earn commissions",       d:"Every time your member gets paid, you automatically earn your %" },
                ].map((s,i)=>(
                  <div key={i} className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{i+1}</div>
                    <div><p className="text-sm font-semibold text-white">{s.t}</p><p className="text-xs text-dark-muted mt-0.5">{s.d}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Team stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="stat-card">
                <p className="text-xs text-dark-muted mb-2">Commission Rate</p>
                <p className="text-2xl font-bold text-brand-400">{team.commissionRate}%</p>
              </div>
              <div className="stat-card">
                <p className="text-xs text-dark-muted mb-2">Team Members</p>
                <p className="text-2xl font-bold text-white">{team.members.length}</p>
              </div>
              <div className="stat-card">
                <p className="text-xs text-dark-muted mb-2">Total Earned by Team</p>
                <p className="text-2xl font-bold text-green-400">
                  {formatCurrency(team.members.reduce((s,m)=>s+m.user.lifetimeEarned,0))}
                </p>
              </div>
            </div>

            {/* Referral link */}
            <div className="card p-5">
              <h2 className="font-bold text-white mb-3">Your Referral Link</h2>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-dark-surface2 border border-dark-border rounded-lg px-4 py-2.5 text-sm text-dark-muted font-mono truncate">
                  {referralLink}
                </div>
                <button
                  onClick={() => {}}
                  className="btn-ghost shrink-0"
                  title="Copy link"
                >
                  <Copy size={14}/> Copy
                </button>
              </div>
              <p className="text-xs text-dark-muted mt-2">New users must sign up within 7 days of clicking your link.</p>
            </div>

            {/* Members table */}
            <div className="card overflow-hidden">
              <div className="p-5 border-b border-dark-border">
                <h2 className="font-bold text-white">Team Members ({team.members.length})</h2>
              </div>
              {team.members.length === 0 ? (
                <div className="text-center py-12 text-dark-muted text-sm">No members yet. Share your referral link!</div>
              ) : (
                <table>
                  <thead><tr><th>Member</th><th>Joined</th><th className="text-right">Total Earned</th><th className="text-right">Your Commission</th></tr></thead>
                  <tbody>
                    {team.members.map(m=>(
                      <tr key={m.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            {m.user.image
                              ? <img src={m.user.image} className="w-7 h-7 rounded-full" alt=""/>
                              : <div className="w-7 h-7 rounded-full bg-brand-500/30 flex items-center justify-center text-brand-400 text-xs font-bold">{m.user.username?.[0]?.toUpperCase()}</div>
                            }
                            <span className="text-sm font-semibold">{m.user.username || m.user.name}</span>
                          </div>
                        </td>
                        <td className="text-sm text-dark-muted">{new Date(m.joinedAt).toLocaleDateString()}</td>
                        <td className="text-right font-semibold text-green-400">{formatCurrency(m.user.lifetimeEarned)}</td>
                        <td className="text-right font-bold text-brand-400">{formatCurrency(m.user.lifetimeEarned * (team.commissionRate/100))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
