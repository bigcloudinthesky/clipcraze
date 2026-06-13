import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { enqueueAnalyticsJob, enqueueFraudCheck } from "@/lib/queues";
import { z } from "zod";

const createSubmissionSchema = z.object({
  campaignId: z.string().cuid(),
  socialAccountId: z.string().cuid(),
  videoUrl: z.string().url(),
  platform: z.enum(["TIKTOK", "INSTAGRAM", "YOUTUBE", "X"]),
  externalVideoId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;
    const { searchParams } = new URL(req.url);
    const campaignId = searchParams.get("campaignId");
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: any = { userId };
    if (campaignId) where.campaignId = campaignId;
    if (status) where.status = status;

    const [clips, total] = await Promise.all([
      prisma.clipSubmission.findMany({
        where,
        skip,
        take: limit,
        include: {
          campaign: { select: { title: true, baseCpm: true, type: true } },
          socialAccount: { select: { platform: true, handle: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.clipSubmission.count({ where }),
    ]);

    return NextResponse.json({
      clips,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("[GET /api/clips]", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const body = await req.json();
    const data = createSubmissionSchema.parse(body);

    // Check user is approved
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { isApproved: true } });
    if (!user?.isApproved) return NextResponse.json({ error: "Account not approved yet" }, { status: 403 });

    // Verify social account ownership
    const socialAccount = await prisma.socialAccount.findUnique({
      where: { id: data.socialAccountId },
    });
    if (!socialAccount || socialAccount.userId !== userId) {
      return NextResponse.json({ error: "Social account not found or unauthorized" }, { status: 403 });
    }

    // Check campaign exists and is active
    const campaign = await prisma.campaign.findUnique({ where: { id: data.campaignId } });
    if (!campaign || campaign.status !== "ACTIVE") {
      return NextResponse.json({ error: "Campaign not active" }, { status: 400 });
    }

    // Check max accounts per platform
    const existingOnPlatform = await prisma.clipSubmission.count({
      where: { campaignId: data.campaignId, userId, platform: data.platform },
    });
    if (existingOnPlatform >= campaign.maxAccountsPerPlatform) {
      return NextResponse.json(
        { error: `Max ${campaign.maxAccountsPerPlatform} accounts per platform on this campaign` },
        { status: 400 }
      );
    }

    const clip = await prisma.clipSubmission.create({
      data: {
        ...data,
        userId,
        status: "PENDING",
      },
      include: {
        campaign: { select: { title: true, baseCpm: true } },
      },
    });

    // Queue analytics job
    await enqueueAnalyticsJob({
      submissionId: clip.id,
      videoUrl: data.videoUrl,
      platform: data.platform,
      externalVideoId: data.externalVideoId,
    });

    // Queue fraud check
    await enqueueFraudCheck({
      submissionId: clip.id,
      campaignId: data.campaignId,
    });

    return NextResponse.json(clip, { status: 201 });
  } catch (error) {
    console.error("[POST /api/clips]", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: "Failed to create submission" }, { status: 500 });
  }
}
