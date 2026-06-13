import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { randomBytes } from "crypto";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;
  const team = await prisma.team.findUnique({
    where: { captainId: userId },
    include: { members: { include: { user: { select: { username: true, name: true, image: true, lifetimeEarned: true } } } } },
  });
  return NextResponse.json(team);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;
  const { commissionRate } = await req.json();
  if (![5, 10].includes(commissionRate)) return NextResponse.json({ error: "Commission must be 5 or 10" }, { status: 400 });
  const existing = await prisma.team.findUnique({ where: { captainId: userId } });
  if (existing) return NextResponse.json({ error: "Team already exists" }, { status: 409 });
  const referralCode = randomBytes(6).toString("hex");
  const team = await prisma.team.create({ data: { captainId: userId, commissionRate, referralCode } });
  return NextResponse.json(team, { status: 201 });
}
