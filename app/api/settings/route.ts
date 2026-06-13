import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error:"Unauthorized" }, { status:401 });
  const userId = (session.user as any).id;
  const { username, bio, privateProfile } = await req.json();
  if (username) {
    const existing = await prisma.user.findFirst({ where: { username, NOT: { id: userId } } });
    if (existing) return NextResponse.json({ error:"Username taken" }, { status:409 });
  }
  const user = await prisma.user.update({ where:{ id:userId }, data:{ username, bio, privateProfile } });
  return NextResponse.json(user);
}
