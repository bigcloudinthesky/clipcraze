import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    const campaign = await prisma.campaign.findUnique({
      where: { id: params.id },
      include: {
        _count: { select: { clipSubmissions: true } },
        clipSubmissions: {
          where: session?.user ? { userId: (session.user as any).id } : { id: "none" },
          select: { id: true, status: true, currentViews: true, estimatedEarnings: true },
        },
      },
    });
    if (!campaign) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(campaign);
  } catch (err) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
