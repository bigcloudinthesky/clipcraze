import { Queue } from "bullmq";
import { getRedisConnection } from "./redis";
import { prisma } from "./db";

// ─── ANALYTICS QUEUE ─────────────────────────────────
export interface AnalyticsJobData {
  submissionId: string;
  videoUrl: string;
  platform: "TIKTOK" | "INSTAGRAM" | "YOUTUBE" | "X";
  externalVideoId?: string;
}

let analyticsQueue: Queue<AnalyticsJobData> | null = null;
function getAnalyticsQueue() {
  if (!analyticsQueue) {
    analyticsQueue = new Queue<AnalyticsJobData>("platform-analytics", {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: true,
        removeOnFail: false,
      },
    });
  }
  return analyticsQueue;
}

// ─── PAYOUT QUEUE ───────────────────────────────────
export interface PayoutJobData {
  submissionId: string;
  viewDelta: bigint;
  baseCpm: number;
}

let payoutQueue: Queue<PayoutJobData> | null = null;
function getPayoutQueue() {
  if (!payoutQueue) {
    payoutQueue = new Queue<PayoutJobData>("platform-payouts", {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "exponential", delay: 10000 },
        removeOnComplete: true,
      },
    });
  }
  return payoutQueue;
}

// ─── FRAUD DETECTION QUEUE ──────────────────────────
export interface FraudCheckJobData {
  submissionId: string;
  campaignId: string;
}

let fraudQueue: Queue<FraudCheckJobData> | null = null;
function getFraudQueue() {
  if (!fraudQueue) {
    fraudQueue = new Queue<FraudCheckJobData>("fraud-detection", {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "fixed", delay: 5000 },
        removeOnComplete: true,
      },
    });
  }
  return fraudQueue;
}

// ─── CAMPAIGN STATUS QUEUE ──────────────────────────
export interface CampaignStatusJobData {
  campaignId: string;
}

let campaignStatusQueue: Queue<CampaignStatusJobData> | null = null;
function getCampaignStatusQueue() {
  if (!campaignStatusQueue) {
    campaignStatusQueue = new Queue<CampaignStatusJobData>("campaign-status", {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "fixed", delay: 5000 },
        removeOnComplete: true,
      },
    });
  }
  return campaignStatusQueue;
}

export async function enqueueAnalyticsJob(data: AnalyticsJobData) {
  return getAnalyticsQueue().add(data.submissionId, data);
}

export async function enqueueFraudCheck(data: FraudCheckJobData) {
  return getFraudQueue().add(data.submissionId, data);
}

export async function enqueueCampaignStatusCheck(campaignId: string) {
  return getCampaignStatusQueue().add(campaignId, { campaignId });
}

export async function enqueuePayout(data: PayoutJobData) {
  return getPayoutQueue().add(data.submissionId, data);
}
