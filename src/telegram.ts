import axios from "axios";
import { config } from "./config";
import { ScanResult } from "./types";
import { logger } from "./logger";

const TELEGRAM_API = `https://api.telegram.org/bot${config.telegramBotToken}`;

export async function sendTelegramMessage(text: string): Promise<void> {
  if (!config.telegramBotToken || !config.telegramChatId) {
    logger.warn("Telegram not configured — skipping notification");
    return;
  }

  try {
    await axios.post(`${TELEGRAM_API}/sendMessage`, {
      chat_id: config.telegramChatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    });
    logger.info("Telegram message sent");
  } catch (err: any) {
    logger.error(`Failed to send Telegram message: ${err.message}`);
  }
}

export async function notifyNewCommunity(result: ScanResult): Promise<void> {
  const { community, contractAddresses, source } = result;

  const message = [
    `<b>New X Community with Solana CA Found</b>`,
    ``,
    `<b>Name:</b> ${escapeHtml(community.name)}`,
    `<b>Description:</b> ${escapeHtml(truncate(community.description, 300))}`,
    `<b>Members:</b> ${community.memberCount ?? "N/A"}`,
    `<b>Contract Address(es):</b>`,
    ...contractAddresses.map((ca) => `<code>${ca}</code>`),
    ``,
    community.url ? `<b>Link:</b> ${community.url}` : "",
    `<b>Source:</b> ${source}`,
    `<b>Found:</b> ${result.foundAt}`,
  ]
    .filter(Boolean)
    .join("\n");

  await sendTelegramMessage(message);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + "..." : text;
}
