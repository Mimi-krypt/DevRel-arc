import { searchCommunitiesViaApi, getCommunityDetails } from "./xapi";
import { searchCommunitiesViaScraping, scrapeCommunityDetails } from "./scraper";
import { detectSolanaAddresses } from "./solana";
import { notifyNewCommunity } from "./telegram";
import { isCommunitySeen, markCommunitySeen } from "./store";
import { Community, ScanResult } from "./types";
import { logger } from "./logger";

/**
 * Run a full scan: search for communities, detect contract addresses,
 * filter out already-seen ones, and send Telegram notifications.
 */
export async function runScan(): Promise<ScanResult[]> {
  logger.info("Starting community scan...");
  const results: ScanResult[] = [];

  // Step 1: Gather communities from API, fall back to scraping
  let communities: Community[] = [];
  let source: "api" | "scrape" = "api";

  try {
    communities = await searchCommunitiesViaApi();
    logger.info(`API returned ${communities.length} communities`);
  } catch (err: any) {
    logger.warn(`API search failed: ${err.message} — falling back to scraping`);
  }

  if (communities.length === 0) {
    source = "scrape";
    try {
      communities = await searchCommunitiesViaScraping();
      logger.info(`Scraping returned ${communities.length} communities`);
    } catch (err: any) {
      logger.error(`Scraping also failed: ${err.message}`);
      return results;
    }
  }

  // Step 2: For each community, check for Solana addresses
  for (const community of communities) {
    if (isCommunitySeen(community.id)) {
      logger.info(`Skipping already-seen community: ${community.id}`);
      continue;
    }

    // Try to enrich with full details
    let enriched = community;
    try {
      const details =
        source === "api"
          ? await getCommunityDetails(community.id)
          : await scrapeCommunityDetails(community.id);

      if (details) {
        enriched = { ...community, ...details };
      }
    } catch {
      // Use what we have
    }

    // Combine all text fields for address detection
    const searchText = [enriched.name, enriched.description].filter(Boolean).join(" ");
    const addresses = detectSolanaAddresses(searchText);

    if (addresses.length > 0) {
      const result: ScanResult = {
        community: enriched,
        contractAddresses: addresses,
        source,
        foundAt: new Date().toISOString(),
      };

      results.push(result);
      logger.info(
        `Found community "${enriched.name}" with ${addresses.length} Solana address(es): ${addresses.join(", ")}`
      );

      // Notify via Telegram
      await notifyNewCommunity(result);
    }

    // Mark as seen regardless (so we don't re-check communities without addresses)
    markCommunitySeen(community.id);
  }

  logger.info(`Scan complete. Found ${results.length} new communities with contract addresses.`);
  return results;
}
