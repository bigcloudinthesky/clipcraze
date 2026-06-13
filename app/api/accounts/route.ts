import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;
  const accounts = await prisma.socialAccount.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
  return NextResponse.json(accounts);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;
  const { platform, handle } = await req.json();
  if (!platform || !handle) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const existing = await prisma.socialAccount.findUnique({ where: { userId_platform_handle: { userId, platform, handle } } });
  if (existing) return NextResponse.json({ error: "Account already connected" }, { status: 409 });

  const account = await prisma.socialAccount.create({
    data: { userId, platform, handle: handle.replace("@", ""), verifyCode: "craze2026", status: "PENDING" },
  });
  return NextResponse.json(account, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await prisma.socialAccount.deleteMany({ where: { id, userId } });
  return NextResponse.json({ ok: true });
}
