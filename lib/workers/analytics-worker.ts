/**
 * Background Worker for Analytics Processing
 * Run separately from the main app: node scripts/analytics-worker.js
 * Or integrate into app startup for production
 */

import { Worker, Job } from "bullmq";
import { getRedisConnection } from "@/lib/redis";
import { prisma } from "@/lib/db";
import { viewScraper } from "@/lib/view-scraper";
import { enqueuePayout, AnalyticsJobData, enqueueFraudCheck } from "@/lib/queues";

const analyticsWorker = new Worker<AnalyticsJobData>(
  "platform-analytics",
  async (job: Job<AnalyticsJobData>) => {
    const { submissionId, videoUrl, platform, externalVideoId } = job.data;

    console.log(`[Analytics Worker] Processing ${submissionId} on ${platform}`);

    try {
      // Get current submission state
      const submission = await prisma.clipSubmission.findUnique({
        where: { id: submissionId },
        include: { campaign: true },
      });

      if (!submission) {
        throw new Error(`Submission ${submissionId} not found`);
      }

      // Scrape current view counts from platform
      let metrics;
      switch (platform) {
        case "TIKTOK":
          metrics = await viewScraper.scrapeTikTok(videoUrl);
          break;
        case "INSTAGRAM":
          metrics = await viewScraper.scrapeInstagram(videoUrl);
          break;
        case "YOUTUBE":
          metrics = await viewScraper.scrapeYouTube(videoUrl);
          break;
        case "X":
          metrics = await viewScraper.scrapeX(videoUrl);
          break;
        default:
          throw new Error(`Unknown platform: ${platform}`);
      }

      // Calculate view delta
      const viewDelta = metrics.views - submission.currentViews;

      if (viewDelta > 0) {
        // Create time-series snapshot for graphing
        await prisma.viewSnapshot.create({
          data: {
            campaignId: submission.campaignId,
            submissionId,
            viewsCaptured: metrics.views,
            likesCaptured: metrics.likes,
            commentsCaptured: metrics.comments,
            sharesCaptured: metrics.shares,
          },
        });

        // Update submission with latest metrics
        await prisma.clipSubmission.update({
          where: { id: submissionId },
          data: {
            currentViews: metrics.views,
            likes: metrics.likes,
            comments: metrics.comments,
            shares: metrics.shares,
            estimatedEarnings: (Number(metrics.views) / 1000) * (submission.campaign.baseCpm || 1),
            lastTrackedAt: new Date(),
            status: submission.status === "PENDING" ? "TRACKING" : submission.status,
          },
        });

        // Queue payout calculation if enabled
        if (process.env.ENABLE_AUTO_PAYOUT === "true") {
          await enqueuePayout({
            submissionId,
            viewDelta: viewDelta,
            baseCpm: submission.campaign.baseCpm || 1,
          });
        }
      }

      // Re-queue for next check (every 5 minutes)
      const delay = 5 * 60 * 1000;
      await job.updateProgress(100);
      
      return { success: true, viewDelta, metrics };
    } catch (error) {
      console.error(`[Analytics Worker] Error processing ${submissionId}:`, error);
      throw error;
    }
  },
  {
    connection: getRedisConnection(),
    concurrency: 10, // Process 10 jobs in parallel
    limiter: {
      max: 100,
      duration: 60000, // 100 jobs per minute
    },
  }
);

// Handle worker events
analyticsWorker.on("error", (error) => {
  console.error("[Analytics Worker] Fatal error:", error);
});

analyticsWorker.on("failed", (job, error) => {
  console.error(`[Analytics Worker] Job ${job?.id} failed:`, error.message);
});

analyticsWorker.on("completed", (job) => {
  console.log(`[Analytics Worker] Completed ${job.id}`);
});

export default analyticsWorker;
