import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const payouts = await prisma.payoutRequest.findMany({
    include: { user: { select: { username: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(payouts);
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id, status, notes } = await req.json();

  const payout = await prisma.payoutRequest.findUnique({ where: { id } });
  if (!payout) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updates: any = { status, notes };
  if (status === "PAID") updates.processedAt = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.payoutRequest.update({ where: { id }, data: updates });
    if (status === "PAID") {
      await tx.user.update({
        where: { id: payout.userId },
        data: { pendingBalance: { decrement: payout.amount } },
      });
    }
    if (status === "REJECTED") {
      await tx.user.update({
        where: { id: payout.userId },
        data: { pendingBalance: { decrement: payout.amount }, availableBalance: { increment: payout.amount } },
      });
    }
  });

  return NextResponse.json({ ok: true });
}
