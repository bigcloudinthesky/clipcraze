export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { prisma, dbReachable } from "@/lib/db";
import { getCategoryLabel } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site";

export const metadata: Metadata = {
  title: "Browse Live Campaigns — Get Paid to Clip",
  description:
    "Browse hundreds of active brand campaigns on ClipCraze. Claim source footage, clip it for TikTok, Instagram, YouTube & X, and earn CPM or bounty rewards for every verified view.",
  keywords: [
    "clipping campaigns",
    "paid video campaigns",
    "brand deals for creators",
    "CPM campaigns",
    "bounty campaigns",
  ],
  alternates: { canonical: `${BASE_URL}/campaigns` },
  openGraph: {
    title: "Browse Live Campaigns — Get Paid to Clip",
    description:
      "Hundreds of active brand campaigns. Clip the footage, publish to your accounts, and earn per verified view.",
    url: `${BASE_URL}/campaigns`,
    type: "website",
  },
};

const CATEGORIES = ["All", "GAMING", "FILM", "SPORTS", "BRAND_PRODUCT", "PODCAST", "OTHER"];

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: { category?: string; type?: string };
}) {
  const where: any = { status: "ACTIVE", isPublic: true };
  if (searchParams.category && searchParams.category !== "All") where.category = searchParams.category;
  if (searchParams.type) where.type = searchParams.type;

  const campaigns = (await dbReachable())
    ? await prisma.campaign
        .findMany({
          where,
          orderBy: { totalBudget: "desc" },
          include: { _count: { select: { clipSubmissions: true } } },
        })
        .catch(() => [])
    : [];

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      {/* Hero */}
      <div className="mb-10 text-center">
        <p className="section-label">Live campaigns</p>
        <h1 className="font-display text-5xl tracking-wide text-white">GET PAID TO CLIP</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-dark-muted">
          {campaigns.length} active campaign{campaigns.length === 1 ? "" : "s"} ready to claim.
          Pick one, clip the footage, and start earning per verified view.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8 flex flex-wrap items-center gap-3">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat}
            href={cat === "All" ? "/campaigns" : `/campaigns?category=${cat}`}
            className={`rounded-full border px-4 py-2 text-xs transition-colors ${
              searchParams.category === cat || (!searchParams.category && cat === "All")
                ? "border-brand-500 bg-brand-500 text-white"
                : "border-dark-border text-dark-muted hover:border-brand-500 hover:text-white"
            }`}
          >
            {cat === "All" ? "All" : getCategoryLabel(cat)}
          </Link>
        ))}
        <div className="ml-auto flex gap-2">
          {["CPM", "BOUNTY"].map((t) => (
            <Link
              key={t}
              href={`/campaigns?type=${t}${searchParams.category ? `&category=${searchParams.category}` : ""}`}
              className={`rounded-full border px-4 py-2 text-xs transition-colors ${
                searchParams.type === t
                  ? "border-brand-500 bg-brand-500/20 text-brand-400"
                  : "border-dark-border text-dark-muted hover:border-brand-500"
              }`}
            >
              {t}
            </Link>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {campaigns.map((camp) => (
          <Link
            key={camp.id}
            href={`/campaigns/${camp.id}`}
            className="card group block overflow-hidden transition-all hover:border-brand-500/40"
          >
            <div className="relative flex h-32 items-center justify-center bg-gradient-to-br from-brand-500/20 to-dark-surface2">
              <span className="px-4 text-center font-display text-xl tracking-widest text-white">
                {camp.title}
              </span>
              <span className="absolute left-3 top-3 rounded-full border border-green-500/30 bg-green-500/15 px-2 py-0.5 text-[10px] font-semibold text-green-400">
                ● LIVE
              </span>
              <span
                className={`absolute right-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  camp.type === "CPM"
                    ? "border border-brand-500/30 bg-brand-500/20 text-brand-400"
                    : "border border-purple-500/30 bg-purple-500/20 text-purple-400"
                }`}
              >
                {camp.type}
              </span>
            </div>

            <div className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-dark-surface2 px-2 py-0.5 text-[10px] text-dark-muted">
                  {getCategoryLabel(camp.category)}
                </span>
                {camp.platforms.map((p) => (
                  <span
                    key={p}
                    className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] text-brand-400"
                  >
                    {p}
                  </span>
                ))}
              </div>

              <div className="mb-3 flex items-end justify-between">
                <div>
                  <p className="mb-0.5 text-[10px] text-dark-muted">Budget</p>
                  <p className="text-xl font-bold text-brand-400">
                    ${camp.totalBudget.toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="mb-0.5 text-[10px] text-dark-muted">
                    {camp.type === "CPM" ? "Per 1K Views" : "Pot"}
                  </p>
                  <p className="text-lg font-bold">
                    {camp.type === "CPM" ? `$${camp.baseCpm}` : `$${camp.bountyPerView?.toFixed(4)}`}
                  </p>
                </div>
              </div>

              <div className="progress-bar mb-2">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.min((camp.spentBudget / camp.totalBudget) * 100, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-dark-muted">
                <span>{Math.round((camp.spentBudget / camp.totalBudget) * 100)}% budget used</span>
                <span>{camp._count.clipSubmissions} joined</span>
              </div>

              <span className="btn-primary mt-4 w-full justify-center text-xs">
                View Campaign <ChevronRight size={12} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {campaigns.length === 0 && (
        <div className="py-20 text-center text-dark-muted">
          <p className="mb-2 text-lg font-semibold">No campaigns found</p>
          <p className="text-sm">Try a different category or check back soon.</p>
        </div>
      )}
    </div>
  );
}
