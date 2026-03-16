import dotenv from "dotenv";
dotenv.config();

export const config = {
  // X API credentials
  xApiKey: process.env.X_API_KEY || "",
  xApiSecret: process.env.X_API_SECRET || "",
  xBearerToken: process.env.X_BEARER_TOKEN || "",

  // Telegram
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || "",
  telegramChatId: process.env.TELEGRAM_CHAT_ID || "",

  // Scheduler: cron expression (default: every day at 9 AM UTC)
  cronSchedule: process.env.CRON_SCHEDULE || "0 9 * * *",

  // Search keywords to find crypto communities on X
  searchKeywords: (process.env.SEARCH_KEYWORDS || "crypto,solana,token,memecoin,defi").split(","),

  // File to persist already-seen communities
  seenDataFile: process.env.SEEN_DATA_FILE || "./data/seen.json",

  // Run mode: "cron" for scheduled, "once" for single run
  runMode: process.env.RUN_MODE || "cron",
};
