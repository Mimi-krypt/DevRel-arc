import axios from "axios";
import * as cheerio from "cheerio";
import { Community } from "./types";
import { logger } from "./logger";
import { config } from "./config";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// Nitter instances as fallback for scraping X content
const NITTER_INSTANCES = [
  "https://nitter.net",
  "https://nitter.privacydev.net",
  "https://nitter.poast.org",
];

/**
 * Scrape X/Nitter search results for community links containing contract addresses.
 * This is the fallback when the X API is unavailable or rate-limited.
 */
export async function searchCommunitiesViaScraping(): Promise<Community[]> {
  const communities: Community[] = [];

  for (const keyword of config.searchKeywords) {
    for (const instance of NITTER_INSTANCES) {
      try {
        const searchUrl = `${instance}/search?f=tweets&q=${encodeURIComponent(
          `community ${keyword} contract address`
        )}`;

        const { data: html } = await axios.get(searchUrl, {
          headers: { "User-Agent": USER_AGENT },
          timeout: 15_000,
        });

        const $ = cheerio.load(html);

        // Extract tweet content from Nitter search results
        $(".timeline-item .tweet-content").each((_, el) => {
          const text = $(el).text();
          // Look for community URLs
          const communityMatch = text.match(
            /(?:twitter|x)\.com\/i\/communities\/(\d+)/i
          );

          if (communityMatch) {
            const communityId = communityMatch[1];
            if (!communities.find((c) => c.id === communityId)) {
              communities.push({
                id: communityId,
                name: `Community ${communityId}`,
                description: text.trim(),
                url: `https://x.com/i/communities/${communityId}`,
              });
            }
          }
        });

        logger.info(
          `Scrape search on ${instance} for "${keyword}": found ${communities.length} community references`
        );

        // If we got results from one instance, no need to try others for this keyword
        if (communities.length > 0) break;
      } catch (err: any) {
        logger.warn(`Scrape failed on ${instance}: ${err.message}`);
        continue;
      }
    }
  }

  return communities;
}

/**
 * Try to scrape community page details from X/Nitter.
 */
export async function scrapeCommunityDetails(communityId: string): Promise<Community | null> {
  for (const instance of NITTER_INSTANCES) {
    try {
      // Nitter doesn't support community pages, so we try X directly
      // This is a best-effort attempt
      const url = `https://x.com/i/communities/${communityId}`;
      const { data: html } = await axios.get(url, {
        headers: { "User-Agent": USER_AGENT },
        timeout: 15_000,
        maxRedirects: 3,
      });

      const $ = cheerio.load(html);

      // Try to extract community info from meta tags
      const name =
        $('meta[property="og:title"]').attr("content") ||
        $("title").text() ||
        `Community ${communityId}`;
      const description =
        $('meta[property="og:description"]').attr("content") || "";

      return {
        id: communityId,
        name,
        description,
        url,
      };
    } catch (err: any) {
      logger.warn(`Could not scrape community ${communityId}: ${err.message}`);
    }
  }
  return null;
}
