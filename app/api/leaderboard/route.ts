import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const tab = searchParams.get("tab") || "earnings";
  const limit = 50;

  const users = await prisma.user.findMany({
    where: { isBanned: false, lifetimeEarned: { gt: 0 } },
    select: {
      id: true, username: true, name: true, image: true,
      level: true, isVerified: true, privateProfile: true,
      lifetimeEarned: true,
      socialAccounts: { select: { followers: true, totalViews: true } },
      _count: { select: { clipSubmissions: true } },
    },
    orderBy: tab === "earnings"
      ? { lifetimeEarned: "desc" }
      : tab === "views"
      ? { clipSubmissions: { _count: "desc" } }
      : { lifetimeEarned: "desc" },
    take: limit,
  });

  const ranked = users.map((u, i) => ({
    rank: i + 1,
    id: u.id,
    username: u.privateProfile ? u.username?.slice(0, 2) + "****" : u.username,
    name: u.privateProfile ? "Private" : u.name,
    image: u.privateProfile ? null : u.image,
    level: u.level,
    isVerified: u.isVerified,
    earned: u.lifetimeEarned,
    views: u.socialAccounts.reduce((sum, a) => sum + Number(a.totalViews), 0),
    followers: u.socialAccounts.reduce((sum, a) => sum + a.followers, 0),
    clips: u._count.clipSubmissions,
  }));

  return NextResponse.json(ranked);
}
