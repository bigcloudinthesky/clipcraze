import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "PENDING";
  const clips = await prisma.clipSubmission.findMany({
    where: { status: status as any },
    include: {
      user: { select: { username: true, name: true, image: true } },
      campaign: { select: { title: true } },
      socialAccount: { select: { platform: true, handle: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json(clips);
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id, status, rejectionReason } = await req.json();
  const clip = await prisma.clipSubmission.update({
    where: { id },
    data: { status, rejectionReason: status === "REJECTED" ? rejectionReason : null },
  });
  return NextResponse.json(clip);
}
