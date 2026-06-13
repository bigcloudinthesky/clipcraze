import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { searchParams } = new URL(req.url);
  const filter = searchParams.get("filter");
  const where: any = {};
  if (filter === "pending") where.isApproved = false;
  if (filter === "banned") where.isBanned = true;
  const users = await prisma.user.findMany({
    where,
    select: {
      id: true, username: true, name: true, email: true, image: true,
      role: true, isApproved: true, isBanned: true, isVerified: true,
      level: true, lifetimeEarned: true, availableBalance: true,
      _count: { select: { clipSubmissions: true, socialAccounts: true } },
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(users);
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id, isApproved, isBanned, isVerified, role } = await req.json();
  const user = await prisma.user.update({
    where: { id },
    data: { isApproved, isBanned, isVerified, role },
  });
  return NextResponse.json(user);
}
