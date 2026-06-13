#!/usr/bin/env node

/**
 * ClipCraze Worker Launcher
 * Starts background job processors (analytics, fraud detection, payouts)
 * 
 * Usage: node scripts/worker.js
 * Or in package.json: "worker": "node scripts/worker.js"
 */

import { Worker } from "bullmq";
import { getRedis } from "../lib/redis";
import { prisma } from "../lib/db";
import { viewScraper } from "../lib/view-scraper";
import analyticsWorker from "../lib/workers/analytics-worker";
import fraudWorker from "../lib/workers/fraud-worker";

const redis = getRedis();

console.log("[Worker] Starting ClipCraze Background Processors...");
console.log(`[Worker] Redis URL: ${process.env.REDIS_URL}`);
console.log(`[Worker] Database: ${process.env.DATABASE_URL?.split("//")[1]?.split("@")[1]}`);

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n[Worker] Shutting down gracefully...");
  
  try {
    await Promise.all([
      analyticsWorker.close(),
      fraudWorker.close(),
      redis.quit(),
      prisma.$disconnect(),
    ]);
    
    console.log("[Worker] All workers stopped.");
    process.exit(0);
  } catch (error) {
    console.error("[Worker] Error during shutdown:", error);
    process.exit(1);
  }
});

// Handle errors
analyticsWorker.on("error", (error) => {
  console.error("[Analytics Worker] Fatal error:", error);
});

fraudWorker.on("error", (error) => {
  console.error("[Fraud Worker] Fatal error:", error);
});

// Log status
setInterval(async () => {
  try {
    const analyticsCount = await redis.llen("bullmq:::platform-analytics");
    const fraudCount = await redis.llen("bullmq:::fraud-detection");
    
    console.log(
      `[Worker] Status - Analytics Queue: ${analyticsCount}, Fraud Queue: ${fraudCount}`
    );
  } catch (error) {
    console.error("[Worker] Status check error:", error);
  }
}, 30000); // Every 30 seconds

console.log("[Worker] All processors running. Press Ctrl+C to stop.");
