export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Script from "next/script";
import { prisma, isBuildPhase, dbReachable } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { notFound } from "next/navigation";
import { getCategoryLabel, formatNumber } from "@/lib/utils";
import { SubmitClipForm } from "@/components/dashboard/submit-clip-form";
import { generateCampaignSchema } from "@/lib/seo";
import { ExternalLink } from "lucide-react";
import Link from "next/link";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site";

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  if (isBuildPhase || !(await dbReachable())) return { title: "Campaign" };

  const campaign = await prisma.campaign
    .findUnique({
      where: { id: params.id },
      select: { title: true, description: true, brandName: true, category: true, type: true },
    })
    .catch(() => null);

  if (!campaign) return { title: "Campaign not found" };

  const title = `${campaign.title} — ${campaign.brandName} Campaign`;
  const description =
    campaign.description?.slice(0, 155) ||
    `Clip the ${campaign.brandName} campaign on ClipCraze and earn ${campaign.type} rewards for every verified view.`;

  return {
    title,
    description,
    alternates: { canonical: `${BASE_URL}/campaigns/${params.id}` },
    openGraph: { title, description, url: `${BASE_URL}/campaigns/${params.id}`, type: "website" },
  };
}

export default async function CampaignDetailPage({ params }: { params: { id: string } }) {
  // If the database is unreachable we cannot resolve the campaign — render 404
  // rather than letting Prisma's native engine crash the server process.
  if (!(await dbReachable())) notFound();

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id ?? null;

  const campaign = await prisma.campaign.findUnique({
    where: { id: params.id },
    include: {
      _count: { select: { clipSubmissions: true } },
      clipSubmissions: {
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          user: { select: { username: true, image: true } },
          socialAccount: { select: { platform: true, handle: true } },
        },
      },
    },
  });

  if (!campaign) notFound();

  // Authed-only data: a logged-in clipper's connected accounts and their clips here.
  const [userAccounts, myClips] = userId
    ? await Promise.all([
        prisma.socialAccount.findMany({ where: { userId, isVerified: true } }),
        prisma.clipSubmission.findMany({
          where: { campaignId: params.id, userId },
          include: { socialAccount: { select: { platform: true, handle: true } } },
        }),
      ])
    : [[], []];

  const budgetPct = Math.min((campaign.spentBudget / campaign.totalBudget) * 100, 100);
  const campaignSchema = generateCampaignSchema(campaign);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <Script
        id="campaign-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(campaignSchema) }}
      />

      {/* Title */}
      <div className="mb-6">
        <Link href="/campaigns" className="text-xs text-dark-muted hover:text-white">
          ← All campaigns
        </Link>
        <h1 className="mt-2 font-display text-4xl tracking-wide text-white">{campaign.title}</h1>
        <p className="text-sm text-dark-muted">by {campaign.brandName}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-5 lg:col-span-2">
          <div className="card p-5">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-dark-surface2 px-3 py-1 text-xs text-dark-muted">
                {getCategoryLabel(campaign.category)}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  campaign.type === "CPM"
                    ? "bg-brand-500/20 text-brand-400"
                    : "bg-purple-500/20 text-purple-400"
                }`}
              >
                {campaign.type}
              </span>
              <span className="rounded-full border border-green-500/30 bg-green-500/15 px-3 py-1 text-xs text-green-400">
                ● {campaign.status}
              </span>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {campaign.type === "CPM" && (
                <div className="stat-card">
                  <p className="mb-1 text-[10px] text-dark-muted">Rate per 1K</p>
                  <p className="text-xl font-bold text-brand-400">${campaign.baseCpm}</p>
                </div>
              )}
              {campaign.type === "BOUNTY" && (
                <div className="stat-card">
                  <p className="mb-1 text-[10px] text-dark-muted">Prize per View</p>
                  <p className="text-xl font-bold text-purple-400">
                    ${campaign.bountyPerView?.toFixed(4)}
                  </p>
                </div>
              )}
              <div className="stat-card">
                <p className="mb-1 text-[10px] text-dark-muted">Budget</p>
                <p className="text-xl font-bold">${campaign.totalBudget.toLocaleString()}</p>
              </div>
              <div className="stat-card">
                <p className="mb-1 text-[10px] text-dark-muted">Tier 1 Min</p>
                <p className="text-xl font-bold">{campaign.minTier1Percentage}%</p>
              </div>
              <div className="stat-card">
                <p className="mb-1 text-[10px] text-dark-muted">Clippers</p>
                <p className="text-xl font-bold">{campaign._count.clipSubmissions}</p>
              </div>
            </div>

            <div className="progress-bar mb-2">
              <div className="progress-fill" style={{ width: `${budgetPct}%` }} />
            </div>
            <p className="text-xs text-dark-muted">
              {budgetPct.toFixed(1)}% of budget used — ${campaign.spentBudget.toLocaleString()} / $
              {campaign.totalBudget.toLocaleString()}
            </p>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 font-bold text-white">Description</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-dark-muted">
              {campaign.description}
            </p>
          </div>

          {campaign.requirements && (
            <div className="card p-5">
              <h2 className="mb-3 font-bold text-white">Requirements</h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-dark-muted">
                {campaign.requirements}
              </p>
            </div>
          )}

          {campaign.assetsUrl && session && (
            <div className="card p-5">
              <h2 className="mb-3 font-bold text-white">Campaign Assets</h2>
              <a
                href={campaign.assetsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex text-sm"
              >
                <ExternalLink size={14} /> Open Assets Folder
              </a>
            </div>
          )}

          {/* Campaign leaderboard */}
          <div className="card p-5">
            <h2 className="mb-4 font-bold text-white">Campaign Leaderboard</h2>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Clipper</th>
                    <th>Platform</th>
                    <th className="text-right">Views</th>
                    <th className="text-right">Earned</th>
                  </tr>
                </thead>
                <tbody>
                  {campaign.clipSubmissions
                    .filter((c) => c.status === "APPROVED" || c.status === "TRACKING")
                    .map((clip, i) => (
                      <tr key={clip.id}>
                        <td className="font-display text-lg text-brand-400">#{i + 1}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            {clip.user.image ? (
                              <img src={clip.user.image} className="h-7 w-7 rounded-full" alt="" />
                            ) : (
                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500/30 text-xs font-bold text-brand-400">
                                {clip.user.username?.[0]?.toUpperCase()}
                              </div>
                            )}
                            <span className="text-sm font-semibold">{clip.user.username}</span>
                          </div>
                        </td>
                        <td>
                          <span className="rounded-full bg-dark-surface2 px-2 py-0.5 text-xs text-dark-muted">
                            {clip.socialAccount.platform}
                          </span>
                        </td>
                        <td className="text-right text-sm">
                          {formatNumber(Number(clip.currentViews))}
                        </td>
                        <td className="text-right text-sm font-bold text-green-400">
                          ${clip.estimatedEarnings.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  {campaign.clipSubmissions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-dark-muted">
                        No clips yet — be the first!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="mb-3 font-bold text-white">Platforms</h2>
            <div className="flex flex-wrap gap-2">
              {campaign.platforms.map((p) => (
                <span
                  key={p}
                  className="rounded-full border border-brand-500/30 bg-brand-500/15 px-3 py-1 text-sm font-medium text-brand-400"
                >
                  {p}
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-dark-muted">
              Max {campaign.maxAccountsPerPlatform} accounts per platform
            </p>
          </div>

          {/* Submit clip — authed only */}
          <div className="card p-5">
            <h2 className="mb-4 font-bold text-white">Submit a Clip</h2>
            {!session ? (
              <div className="py-4 text-center">
                <p className="mb-3 text-xs text-dark-muted">
                  Sign in to claim this campaign and submit your clips.
                </p>
                <Link href="/login" className="btn-primary mx-auto w-fit text-xs">
                  Sign in to submit
                </Link>
              </div>
            ) : userAccounts.length === 0 ? (
              <div className="py-4 text-center">
                <p className="mb-3 text-xs text-dark-muted">
                  Connect and verify a social account first
                </p>
                <Link href="/accounts" className="btn-primary mx-auto w-fit text-xs">
                  Connect Account
                </Link>
              </div>
            ) : (
              <SubmitClipForm
                campaignId={params.id}
                accounts={userAccounts}
                platforms={campaign.platforms}
              />
            )}
          </div>

          {/* My clips */}
          {myClips.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 font-bold text-white">My Clips ({myClips.length})</h2>
              <div className="space-y-2">
                {myClips.map((clip) => (
                  <div key={clip.id} className="rounded-lg bg-dark-surface2 p-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-semibold text-white">
                          {clip.socialAccount.handle}
                        </p>
                        <p className="text-[10px] text-dark-muted">{clip.socialAccount.platform}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          clip.status === "APPROVED"
                            ? "bg-green-500/15 text-green-400"
                            : clip.status === "REJECTED"
                              ? "bg-red-500/15 text-red-400"
                              : clip.status === "TRACKING"
                                ? "bg-brand-500/15 text-brand-400"
                                : "bg-yellow-500/15 text-yellow-400"
                        }`}
                      >
                        {clip.status}
                      </span>
                    </div>
                    <div className="mt-2 flex justify-between text-xs">
                      <span className="text-dark-muted">
                        {formatNumber(Number(clip.currentViews))} views
                      </span>
                      <span className="font-semibold text-green-400">
                        ${clip.estimatedEarnings.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
