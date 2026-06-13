import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function isAdmin(req: NextRequest) {
  const session = await getServerSession(authOptions);
  return session && (session.user as any).role === "ADMIN";
}

export async function GET(req: NextRequest) {
  if (!await isAdmin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { clipSubmissions: true } } },
  });
  return NextResponse.json(campaigns);
}

export async function POST(req: NextRequest) {
  if (!await isAdmin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const {
    title, description, brandName, coverImage, category, type,
    baseCpm, bountyPerView, totalBudget,
    platforms, maxAccountsPerPlatform, assetsUrl, requirements,
    startDate, endDate, isPublic, status,
  } = body;

  const campaign = await prisma.campaign.create({
    data: {
      title, description, brandName, coverImage, category, type,
      baseCpm: baseCpm ? parseFloat(baseCpm) : 0,
      bountyPerView: bountyPerView ? parseFloat(bountyPerView) : undefined,
      totalBudget: parseFloat(totalBudget),
      remainingBudget: parseFloat(totalBudget),
      platforms: platforms || [],
      maxAccountsPerPlatform: maxAccountsPerPlatform || 2,
      assetsUrl, requirements,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      isPublic: isPublic ?? true,
      status: status || "DRAFT",
    },
  });
  return NextResponse.json(campaign, { status: 201 });
}
