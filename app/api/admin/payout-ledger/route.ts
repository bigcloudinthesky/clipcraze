import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { payoutCalculator } from "@/lib/payout-calculator";
import { z } from "zod";

const executePayoutSchema = z.object({
  submissionId: z.string().cuid(),
  viewDelta: z.bigint().positive(),
  baseCpm: z.number().positive(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can process payouts" },
        { status: 403 }
      );
    }

    const data = executePayoutSchema.parse(await req.json());

    // Validate submission exists and get details
    const submission = await prisma.clipSubmission.findUnique({
      where: { id: data.submissionId },
      include: {
        campaign: true,
        user: true,
      },
    });

    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    // Validate submission
    const { isValid, reason } = await payoutCalculator.validateSubmission(
      data.submissionId
    );

    if (!isValid) {
      return NextResponse.json(
        { error: "Submission does not qualify for payout", reason },
        { status: 400 }
      );
    }

    // Calculate payout with fraud penalties and geo multipliers
    const calculation = payoutCalculator.calculate({
      viewDelta: data.viewDelta,
      baseCpm: data.baseCpm,
      tier1Percentage: submission.tier1Percentage,
      botScore: submission.botScore,
      altAccountScore: submission.altAccountScore,
      deletedFlag: submission.deletedFlag,
    });

    if (!calculation.isQualified) {
      // Flag the submission if fraud detected
      await prisma.fraudFlag.upsert({
        where: { submissionId: data.submissionId },
        create: {
          submissionId: data.submissionId,
          reason: calculation.rejectionReason || "Failed payout validation",
          severity: calculation.fraudScore,
          status: "PENDING",
        },
        update: {
          reason: calculation.rejectionReason || "Failed payout validation",
          severity: calculation.fraudScore,
        },
      });

      return NextResponse.json(
        { error: "Payout rejected due to fraud flags", details: calculation },
        { status: 400 }
      );
    }

    // Atomic transaction: deduct from campaign budget and create payout record
    // This uses database-level row locking to prevent race conditions
    const payout = await prisma.$transaction(async (tx) => {
      // Lock the campaign row for update
      const campaign = await tx.$queryRaw<
        Array<{ id: string; remainingBudget: number }>
      >`
        SELECT id, "remainingBudget" FROM "Campaign" WHERE id = ${submission.campaignId} FOR UPDATE
      `;

      if (!campaign || campaign.length === 0) {
        throw new Error("Campaign not found");
      }

      const [campaignRow] = campaign;
      const finalAmount = Math.min(calculation.finalAmount, campaignRow.remainingBudget);

      // Update campaign budget
      await tx.campaign.update({
        where: { id: submission.campaignId },
        data: {
          remainingBudget: {
            decrement: finalAmount,
          },
          spentBudget: {
            increment: finalAmount,
          },
          // Auto-pause if budget exhausted
          status:
            campaignRow.remainingBudget - finalAmount <= 0
              ? "PAUSED"
              : undefined,
        },
      });

      // Create payout record
      const payoutRecord = await tx.payout.create({
        data: {
          campaignId: submission.campaignId,
          submissionId: data.submissionId,
          creatorId: submission.userId,
          baseAmount: calculation.baseAmount,
          geoMultiplier: calculation.geoMultiplier,
          fraudPenalty: calculation.fraudPenalty,
          finalAmount: finalAmount,
          viewDelta: data.viewDelta,
          baseCpm: data.baseCpm,
          paymentStatus: "PENDING",
          executedAt: new Date(),
        },
      });

      // Update creator balance
      await tx.user.update({
        where: { id: submission.userId },
        data: {
          pendingBalance: {
            increment: finalAmount,
          },
        },
      });

      return payoutRecord;
    });

    return NextResponse.json(
      { 
        success: true, 
        payout, 
        calculation 
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/payout-ledger]", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to process payout" },
      { status: 500 }
    );
  }
}

// GET endpoint to view payout history
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const campaignId = searchParams.get("campaignId");
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: any = {};
    if (campaignId) where.campaignId = campaignId;
    if (status) where.paymentStatus = status;

    const [payouts, total] = await Promise.all([
      prisma.payout.findMany({
        where,
        skip,
        take: limit,
        orderBy: { executedAt: "desc" },
        include: {
          creator: { select: { name: true, email: true } },
          submission: { select: { videoUrl: true, platform: true } },
          campaign: { select: { title: true } },
        },
      }),
      prisma.payout.count({ where }),
    ]);

    return NextResponse.json({
      payouts,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("[GET /api/admin/payout-ledger]", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
