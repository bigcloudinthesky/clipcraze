import { MetadataRoute } from "next";
import { prisma, isBuildPhase, dbReachable } from "@/lib/db";

export const revalidate = 3600; // Revalidate once per hour

async function getCampaigns() {
  // Skip the DB at build time and whenever it is unreachable (the engine can
  // hard-crash the process on a dead connection); ISR repopulates the sitemap
  // at runtime once the DB is back. See lib/db.ts.
  if (isBuildPhase || !(await dbReachable())) return [];
  try {
    const campaigns = await prisma.campaign.findMany({
      where: { status: "ACTIVE", isPublic: true },
      select: { id: true, updatedAt: true },
      take: 50000, // Sitemap limit
    });
    return campaigns || [];
  } catch (error) {
    console.error("[Sitemap] Error fetching campaigns:", error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://clipcraze.site";

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${baseUrl}/campaigns`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/leaderboard`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/how-it-works`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  // Dynamic campaign pages
  const campaigns = await getCampaigns();
  const campaignPages: MetadataRoute.Sitemap = campaigns.map((campaign) => ({
    url: `${baseUrl}/campaigns/${campaign.id}`,
    lastModified: campaign.updatedAt,
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));

  return [...staticPages, ...campaignPages];
}
