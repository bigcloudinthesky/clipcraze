export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { prisma, dbReachable } from "@/lib/db";
import { formatCurrency, formatNumber } from "@/lib/utils";
import Link from "next/link";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site";

export const metadata: Metadata = {
  title: "Creator Leaderboard — Top Earning Clippers",
  description:
    "See the top-earning clippers on ClipCraze ranked by earnings, views, and followers. Discover who is winning the creator economy one viral clip at a time.",
  keywords: [
    "top clippers",
    "creator leaderboard",
    "highest earning creators",
    "viral clip rankings",
  ],
  alternates: { canonical: `${BASE_URL}/leaderboard` },
  openGraph: {
    title: "Creator Leaderboard — Top Earning Clippers",
    description: "The top-earning clippers on ClipCraze, ranked by earnings, views, and followers.",
    url: `${BASE_URL}/leaderboard`,
    type: "website",
  },
};

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const tab = searchParams.tab || "earnings";

  const users = (await dbReachable())
    ? await prisma.user
        .findMany({
          where: { isBanned: false, lifetimeEarned: { gt: 0 } },
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
            level: true,
            isVerified: true,
            privateProfile: true,
            lifetimeEarned: true,
            socialAccounts: { select: { followers: true, totalViews: true } },
            _count: { select: { clipSubmissions: true } },
          },
          orderBy: { lifetimeEarned: "desc" },
          take: 100,
        })
        .catch(() => [])
    : [];

  const ranked = users.map((u, i) => ({
    rank: i + 1,
    ...u,
    totalFollowers: u.socialAccounts.reduce((s, a) => s + a.followers, 0),
    totalViews: u.socialAccounts.reduce((s, a) => s + Number(a.totalViews), 0),
  }));

  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  const podiumOrder = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;
  const podiumHeight = ["h-24", "h-32", "h-20"];
  const podiumLabel = ["2nd", "1st", "3rd"];

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <div className="mb-8 text-center">
        <p className="section-label">Hall of fame</p>
        <h1 className="font-display text-5xl tracking-wide text-white">CREATOR LEADERBOARD</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-dark-muted">
          The top clippers earning real money across the platform. Think you can crack the top 100?
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex justify-center gap-2">
        {["earnings", "views", "followers"].map((t) => (
          <Link
            key={t}
            href={`/leaderboard?tab=${t}`}
            className={`rounded-full px-5 py-2 text-sm font-semibold capitalize transition-colors ${
              tab === t
                ? "bg-brand-500 text-white"
                : "border border-dark-border bg-dark-surface text-dark-muted hover:text-white"
            }`}
          >
            {t}
          </Link>
        ))}
      </div>

      {/* Podium */}
      {top3.length === 3 && (
        <div className="flex items-end justify-center gap-4 py-6">
          {podiumOrder.map((u, i) => (
            <div key={u.id} className="flex flex-col items-center gap-3">
              {u.image ? (
                <img src={u.image} className="h-14 w-14 rounded-full border-2 border-brand-500" alt="" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-brand-500 bg-brand-500/30 text-xl font-bold text-brand-400">
                  {(u.username || u.name || "?")[0].toUpperCase()}
                </div>
              )}
              <p className="text-sm font-bold text-white">
                {u.privateProfile ? "Private" : u.username || u.name}
              </p>
              <p className="text-xs font-bold text-green-400">{formatCurrency(u.lifetimeEarned)}</p>
              <div
                className={`${podiumHeight[i]} flex w-24 items-start justify-center rounded-t-xl border border-brand-500/40 bg-brand-500/20 pt-2`}
              >
                <span className="font-display text-lg text-brand-400">{podiumLabel[i]}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Clipper</th>
                <th className="text-right">Views</th>
                <th className="text-right">Followers</th>
                <th className="text-right">Clips</th>
                <th className="text-right">Earned</th>
              </tr>
            </thead>
            <tbody>
              {rest.map((u) => (
                <tr key={u.id}>
                  <td className="font-display text-lg text-dark-muted">#{u.rank}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      {u.image ? (
                        <img src={u.image} className="h-8 w-8 rounded-full" alt="" />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500/20 text-xs font-bold text-brand-400">
                          {(u.username || u.name || "?")[0].toUpperCase()}
                        </div>
                      )}
                      <span className="text-sm font-semibold">
                        {u.privateProfile ? "Private" : u.username || u.name}
                      </span>
                      {u.isVerified && (
                        <span className="rounded-full bg-brand-500/20 px-1.5 py-0.5 text-[10px] text-brand-400">
                          ✓
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="text-right text-sm text-dark-muted">{formatNumber(u.totalViews)}</td>
                  <td className="text-right text-sm text-dark-muted">
                    {formatNumber(u.totalFollowers)}
                  </td>
                  <td className="text-right text-sm text-dark-muted">{u._count.clipSubmissions}</td>
                  <td className="text-right font-bold text-green-400">
                    {formatCurrency(u.lifetimeEarned)}
                  </td>
                </tr>
              ))}
              {ranked.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-dark-muted">
                    No ranked clippers yet — be the first to earn.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
