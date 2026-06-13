import { prisma } from "./db";

/**
 * Payout Calculation Engine
 * 
 * Formula:
 * Payout = (ΔV_raw / 1000 × CPM_base) × G_geo × (1 - F_fraud)
 * 
 * Where:
 * - ΔV_raw: Raw view count delta
 * - CPM_base: Base CPM rate from campaign
 * - G_geo: Geographic multiplier (0.0 to 1.0)
 * - F_fraud: Fraud penalty (0.0 to 1.0)
 */

export interface PayoutCalculationInput {
  viewDelta: bigint;
  baseCpm: number;
  tier1Percentage: number;
  botScore: number;
  altAccountScore: number;
  deletedFlag: boolean;
  minTier1Required?: number;
}

export interface PayoutCalculationResult {
  baseAmount: number;
  geoMultiplier: number;
  fraudScore: number;
  fraudPenalty: number;
  finalAmount: number;
  isQualified: boolean;
  rejectionReason?: string;
}

export class PayoutCalculator {
  /**
   * Calculate geographic multiplier based on Tier 1 viewer percentage
   * Tier 1 = US, UK, CA
   */
  private calculateGeoMultiplier(tier1Percentage: number): number {
    if (tier1Percentage >= 0.25) return 1.0;
    if (tier1Percentage >= 0.1) return 0.5;
    return 0.0;
  }

  /**
   * Calculate cumulative fraud score using max of all fraud indicators
   * F_fraud = max(S_bot, S_alt, S_del)
   */
  private calculateFraudScore(
    botScore: number,
    altAccountScore: number,
    deletedFlag: boolean
  ): number {
    const deleteScore = deletedFlag ? 1.0 : 0.0;
    const scores = [botScore, altAccountScore, deleteScore];
    return Math.max(...scores);
  }

  /**
   * Main payout calculation function
   */
  calculate(input: PayoutCalculationInput): PayoutCalculationResult {
    const minTier1 = input.minTier1Required ?? 0.25;

    // Check geographic qualification
    if (input.tier1Percentage < 0.1) {
      return {
        baseAmount: 0,
        geoMultiplier: 0,
        fraudScore: 0,
        fraudPenalty: 0,
        finalAmount: 0,
        isQualified: false,
        rejectionReason: "Insufficient Tier 1 viewer percentage (< 10%)",
      };
    }

    // Check for deleted/removed content
    if (input.deletedFlag) {
      return {
        baseAmount: 0,
        geoMultiplier: 0,
        fraudScore: 1.0,
        fraudPenalty: 1.0,
        finalAmount: 0,
        isQualified: false,
        rejectionReason: "Video deleted, private, or comments disabled",
      };
    }

    // Calculate base payout: (views / 1000) * CPM
    const baseAmount = (Number(input.viewDelta) / 1000) * input.baseCpm;

    // Calculate geographic multiplier
    const geoMultiplier = this.calculateGeoMultiplier(input.tier1Percentage);

    // Calculate fraud score and penalty
    const fraudScore = this.calculateFraudScore(
      input.botScore,
      input.altAccountScore,
      input.deletedFlag
    );
    const fraudPenalty = Math.min(fraudScore, 1.0); // Cap at 100%

    // Final calculation
    const finalAmount = baseAmount * geoMultiplier * (1 - fraudPenalty);

    return {
      baseAmount,
      geoMultiplier,
      fraudScore,
      fraudPenalty,
      finalAmount: Math.max(finalAmount, 0),
      isQualified: finalAmount > 0,
    };
  }

  /**
   * Check if submission qualifies for payout before processing
   */
  async validateSubmission(submissionId: string): Promise<{
    isValid: boolean;
    reason?: string;
  }> {
    const submission = await prisma.clipSubmission.findUnique({
      where: { id: submissionId },
      include: { campaign: true },
    });

    if (!submission) {
      return { isValid: false, reason: "Submission not found" };
    }

    if (submission.campaign.status === "PAUSED") {
      return { isValid: false, reason: "Campaign is paused" };
    }

    if (submission.campaign.remainingBudget <= 0) {
      return { isValid: false, reason: "Campaign budget exhausted" };
    }

    if (submission.status === "REJECTED") {
      return { isValid: false, reason: "Submission rejected" };
    }

    return { isValid: true };
  }
}

export const payoutCalculator = new PayoutCalculator();
