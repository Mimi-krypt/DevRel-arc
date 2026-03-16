import { CronJob } from "cron";
import { config } from "./config";
import { runScan } from "./scanner";
import { logger } from "./logger";

async function main() {
  logger.info("X Community Contract Scanner starting up");
  logger.info(`Mode: ${config.runMode}`);

  if (config.runMode === "once") {
    // Single run mode — scan once and exit
    const results = await runScan();
    logger.info(`Found ${results.length} communities with Solana contract addresses`);
    process.exit(0);
  }

  // Cron mode — run on schedule
  logger.info(`Scheduling scans with cron: ${config.cronSchedule}`);

  const job = new CronJob(config.cronSchedule, async () => {
    try {
      const results = await runScan();
      logger.info(`Scheduled scan found ${results.length} new results`);
    } catch (err: any) {
      logger.error(`Scheduled scan failed: ${err.message}`);
    }
  });

  job.start();
  logger.info("Scanner is running. Waiting for next scheduled scan...");

  // Also run immediately on startup
  logger.info("Running initial scan...");
  try {
    await runScan();
  } catch (err: any) {
    logger.error(`Initial scan failed: ${err.message}`);
  }
}

main().catch((err) => {
  logger.error(`Fatal error: ${err.message}`);
  process.exit(1);
});
