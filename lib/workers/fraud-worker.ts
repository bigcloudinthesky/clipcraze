/**
 * Fraud Detection Worker
 *
 * Analyzes submissions for bot activity, engagement anomalies, alternate-account
 * farming, content availability, and geographic-targeting compliance.
 *
 * Implements the platform's cumulative fraud penalty from the payout formula:
 *     F_fraud = max(S_bot, S_alt, S_del)
 * and the Tier-1 geo gate (US / UK / CA) used by the geographic multiplier.
 */

import { Worker, Job } from "bullmq";
import { getRedisConnection } from "@/lib/redis";
import { prisma } from "@/lib/db";
import { FraudCheckJobData } from "@/lib/queues";

const TIER1_COUNTRIES = ["US", "GB", "UK", "CA"];

/** Derive the Tier-1 viewer ratio from an audienceGeo JSON map ({ "US": 0.4, ... } or raw counts). */
function computeTier1Ratio(audienceGeo: unknown, fallback: number): number {
  if (!audienceGeo || typeof audienceGeo !== "object") return fallback;
  const geo = audienceGeo as Record<string, number>;
  const total = Object.values(geo).reduce((s, v) => s + (Number(v) || 0), 0);
  if (total <= 0) return fallback;
  const tier1 = TIER1_COUNTRIES.reduce((s, c) => s + (Number(geo[c]) || 0), 0);
  return tier1 / total;
}

const fraudWorker = new Worker<FraudCheckJobData>(
  "fraud-detection",
  async (job: Job<FraudCheckJobData>) => {
    const { submissionId, campaignId } = job.data;

    console.log(`[Fraud Worker] Analyzing ${submissionId}`);

    try {
      const submission = await prisma.clipSubmission.findUnique({
        where: { id: submissionId },
        include: {
          campaign: true,
          user: { include: { socialAccounts: true } },
          viewSnapshots: { orderBy: { capturedAt: "desc" }, take: 12 },
        },
      });

      if (!submission) {
        throw new Error(`Submission ${submissionId} not found`);
      }

      let botScore = 0;
      let altAccountScore = 0;
      let deletedFlag = false;

      const views = Number(submission.currentViews) || 1;
      const likes = Number(submission.likes);
      const comments = Number(submission.comments);

      // ─── BOT DETECTION: engagement-ratio anomalies ──────────────
      // Healthy human engagement sits roughly at 2–10% likes and 0.5–2% comments.
      const likesRatio = likes / views;
      const commentsRatio = comments / views;

      if (likesRatio > 0.15 || likesRatio < 0.005) botScore += 0.4;
      if (commentsRatio > 0.05 || commentsRatio < 0.0001) botScore += 0.3;

      // Likes that wildly exceed comments-and-shares in an impossible way, or
      // engagement that is effectively zero on a high-view video, reads as botted.
      if (views > 10_000 && likes === 0 && comments === 0) botScore += 0.3;

      // ─── BOT DETECTION: view-velocity spike (botted traffic) ────
      // Compare the most recent capture interval against the median interval.
      // A single interval that dwarfs the rest signals a purchased view burst.
      if (submission.viewSnapshots.length >= 3) {
        const snaps = submission.viewSnapshots; // desc by capturedAt
        const deltas: number[] = [];
        for (let i = 0; i < snaps.length - 1; i++) {
          const dv = Number(snaps[i].viewsCaptured) - Number(snaps[i + 1].viewsCaptured);
          const dtMin = Math.max(
            1,
            (snaps[i].capturedAt.getTime() - snaps[i + 1].capturedAt.getTime()) / 60_000
          );
          deltas.push(dv / dtMin); // views per minute
        }
        const sorted = [...deltas].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)] || 1;
        const latest = deltas[0] || 0;
        if (median > 0 && latest > median * 8) botScore += 0.3;
      }

      // ─── ALTERNATE-ACCOUNT FARMING ──────────────────────────────
      const userAccountsOnPlatform = submission.user.socialAccounts.filter(
        (acc) => acc.platform === submission.platform
      );

      if (userAccountsOnPlatform.length > 1) {
        const siblingSubmissions = await prisma.clipSubmission.count({
          where: {
            userId: submission.user.id,
            platform: submission.platform,
            campaignId,
            id: { not: submissionId },
          },
        });
        // Multiple accounts from the same user feeding one campaign → alt farming.
        if (siblingSubmissions >= 1) altAccountScore += 0.5;
        if (siblingSubmissions >= 3) altAccountScore += 0.3;
      }

      // ─── CONTENT AVAILABILITY (S_del) ───────────────────────────
      // A production deployment re-checks the platform API for deleted/private
      // posts or disabled comments. We honour an already-set deletedFlag and
      // also treat a tracked post that has gone fully cold (no views captured)
      // as unavailable.
      if (submission.deletedFlag) {
        deletedFlag = true;
      } else if (
        submission.status === "TRACKING" &&
        Number(submission.currentViews) === 0 &&
        submission.lastTrackedAt
      ) {
        deletedFlag = true;
      }

      // ─── GEOGRAPHIC TARGETING (Tier-1 gate) ─────────────────────
      const minTier1 = (submission.campaign.minTier1Percentage ?? 25) / 100;
      const tier1Percentage = computeTier1Ratio(
        submission.audienceGeo,
        submission.tier1Percentage || 0.2
      );
      const geoNonCompliant = tier1Percentage < Math.min(minTier1, 0.1);

      // ─── CUMULATIVE FRAUD SCORE  F_fraud = max(S_bot, S_alt, S_del) ──
      botScore = Math.min(botScore, 1.0);
      altAccountScore = Math.min(altAccountScore, 1.0);
      const fraudScore = Math.max(botScore, altAccountScore, deletedFlag ? 1.0 : 0);

      const isFlagged = fraudScore > 0.5 || geoNonCompliant;
      const flagReason = isFlagged
        ? [
            fraudScore > 0.5 && `Fraud ${(fraudScore * 100).toFixed(0)}% (bot ${(botScore * 100).toFixed(0)}%, alt ${(altAccountScore * 100).toFixed(0)}%${deletedFlag ? ", content unavailable" : ""})`,
            geoNonCompliant && `Tier-1 viewers ${(tier1Percentage * 100).toFixed(0)}% below ${(minTier1 * 100).toFixed(0)}% target`,
          ]
            .filter(Boolean)
            .join("; ")
        : null;

      await prisma.clipSubmission.update({
        where: { id: submissionId },
        data: {
          botScore,
          altAccountScore,
          deletedFlag,
          tier1Percentage,
          fraudScore,
          isFlagged,
          flagReason: flagReason ?? undefined,
        },
      });

      if (isFlagged) {
        await prisma.fraudFlag.upsert({
          where: { submissionId },
          create: {
            submissionId,
            reason: flagReason ?? `Fraud score ${(fraudScore * 100).toFixed(1)}%`,
            severity: Math.max(fraudScore, geoNonCompliant ? 0.5 : 0),
            status: "PENDING",
          },
          update: {
            reason: flagReason ?? `Fraud score ${(fraudScore * 100).toFixed(1)}%`,
            severity: Math.max(fraudScore, geoNonCompliant ? 0.5 : 0),
          },
        });
      }

      console.log(
        `[Fraud Worker] ${submissionId} → fraud ${fraudScore.toFixed(2)} ` +
          `(bot ${botScore.toFixed(2)}, alt ${altAccountScore.toFixed(2)}, del ${deletedFlag}), ` +
          `tier1 ${(tier1Percentage * 100).toFixed(0)}%, flagged=${isFlagged}`
      );

      return {
        success: true,
        fraudScore,
        botScore,
        altAccountScore,
        deletedFlag,
        tier1Percentage,
        geoNonCompliant,
        flagged: isFlagged,
      };
    } catch (error) {
      console.error(`[Fraud Worker] Error analyzing ${submissionId}:`, error);
      throw error;
    }
  },
  {
    connection: getRedisConnection(),
    concurrency: 5,
  }
);

fraudWorker.on("failed", (job, error) => {
  console.error(`[Fraud Worker] Job ${job?.id} failed:`, error.message);
});

fraudWorker.on("completed", (job) => {
  console.log(`[Fraud Worker] Completed ${job.id}`);
});

export default fraudWorker;
