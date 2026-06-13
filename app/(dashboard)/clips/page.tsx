export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Header } from "@/components/dashboard/header";
import { formatNumber, formatCurrency } from "@/lib/utils";

export default async function ClipsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id;

  const clips = await prisma.clipSubmission.findMany({
    where: { userId },
    include: {
      campaign: { select: { title: true, type: true, baseCpm: true } },
      socialAccount: { select: { platform: true, handle: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const totalViews = clips.reduce((s, c) => s + Number(c.currentViews), 0);
  const totalEarned = clips.reduce((s, c) => s + c.estimatedEarnings, 0);
  const totalEngagement = clips.reduce((s, c) => s + Number(c.likes) + Number(c.comments), 0);

  const statusColor: Record<string, string> = {
    PENDING: "bg-yellow-500/15 text-yellow-400",
    APPROVED: "bg-green-500/15 text-green-400",
    TRACKING: "bg-brand-500/15 text-brand-400",
    REJECTED: "bg-red-500/15 text-red-400",
  };

  return (
    <div>
      <Header title="Clips" subtitle="Manage your clips and track performance" />
      <div className="p-6 space-y-6">

        <div className="grid grid-cols-3 gap-4">
          <div className="stat-card">
            <p className="text-xs text-dark-muted mb-2">Total Clips</p>
            <p className="text-2xl font-bold text-white">{clips.length}</p>
          </div>
          <div className="stat-card">
            <p className="text-xs text-dark-muted mb-2">Total Views</p>
            <p className="text-2xl font-bold text-brand-400">{formatNumber(totalViews)}</p>
          </div>
          <div className="stat-card">
            <p className="text-xs text-dark-muted mb-2">Engagement</p>
            <p className="text-2xl font-bold text-white">{formatNumber(totalEngagement)}</p>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="p-5 border-b border-dark-border">
            <h2 className="font-bold text-white">All Clips ({clips.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Campaign</th><th>Account</th><th>Platform</th>
                  <th className="text-right">Views</th><th className="text-right">Likes</th>
                  <th className="text-right">Earned</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {clips.map((clip) => (
                  <tr key={clip.id}>
                    <td>
                      <p className="font-semibold text-white text-sm">{clip.campaign.title}</p>
                      <p className="text-xs text-dark-muted">{clip.campaign.type} • {clip.campaign.baseCpm ? `$${clip.campaign.baseCpm}/1K` : "Bounty"}</p>
                    </td>
                    <td className="text-sm text-dark-muted">@{clip.socialAccount.handle}</td>
                    <td><span className="text-xs bg-dark-surface2 px-2 py-0.5 rounded-full text-dark-muted">{clip.socialAccount.platform}</span></td>
                    <td className="text-right font-semibold">{formatNumber(Number(clip.currentViews))}</td>
                    <td className="text-right text-dark-muted">{formatNumber(Number(clip.likes))}</td>
                    <td className="text-right font-bold text-green-400">${clip.estimatedEarnings.toFixed(2)}</td>
                    <td>
                      <span className={`text-[10px] px-2 py-1 rounded-full font-semibold ${statusColor[clip.status] ?? ""}`}>
                        {clip.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {clips.length === 0 && (
                  <tr><td colSpan={7} className="text-center text-dark-muted py-12">No clips submitted yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
