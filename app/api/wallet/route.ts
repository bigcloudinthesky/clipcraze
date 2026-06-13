import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;
  const [user, payouts] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { availableBalance: true, pendingBalance: true, lifetimeEarned: true },
    }),
    prisma.payoutRequest.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);
  return NextResponse.json({ ...user, payouts });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;
  const body = await req.json();
  const { amount, method, address } = body;

  if (!amount || !method || !address) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  if (amount < 10) return NextResponse.json({ error: "Minimum payout is $10" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { availableBalance: true } });
  if (!user || user.availableBalance < amount) return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });

  const [payout] = await prisma.$transaction([
    prisma.payoutRequest.create({ data: { userId, amount, method, address } }),
    prisma.user.update({ where: { id: userId }, data: { availableBalance: { decrement: amount }, pendingBalance: { increment: amount } } }),
  ]);

  return NextResponse.json(payout, { status: 201 });
}
