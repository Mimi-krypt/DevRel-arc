import { TwitterApi } from "twitter-api-v2";
import { config } from "./config";
import { Community } from "./types";
import { logger } from "./logger";

let client: TwitterApi | null = null;

function getClient(): TwitterApi {
  if (!client) {
    if (!config.xBearerToken) {
      throw new Error("X_BEARER_TOKEN not set");
    }
    client = new TwitterApi(config.xBearerToken);
  }
  return client;
}

/**
 * Search X for communities using the API v2 search endpoint.
 * Searches for tweets mentioning communities + crypto keywords,
 * then extracts community info from the results.
 */
export async function searchCommunitiesViaApi(): Promise<Community[]> {
  const api = getClient();
  const communities: Community[] = [];

  for (const keyword of config.searchKeywords) {
    try {
      // Search for recent tweets that mention communities and our keywords
      // X Communities don't have a dedicated API, so we search for
      // tweets/posts within communities or referencing them
      const query = `"community" ${keyword} (CA OR "contract address" OR "token address")`;

      const result = await api.v2.search(query, {
        max_results: 50,
        "tweet.fields": ["created_at", "author_id", "text", "entities"],
        expansions: ["author_id"],
        "user.fields": ["name", "description", "public_metrics"],
      });

      for await (const tweet of result) {
        // Extract community references from tweet text
        // Look for x.com/i/communities/ URLs in the tweet
        const communityUrlMatch = tweet.text.match(
          /(?:twitter|x)\.com\/i\/communities\/(\d+)/i
        );

        if (communityUrlMatch) {
          const communityId = communityUrlMatch[1];
          if (!communities.find((c) => c.id === communityId)) {
            communities.push({
              id: communityId,
              name: `Community ${communityId}`,
              description: tweet.text,
              url: `https://x.com/i/communities/${communityId}`,
              createdAt: tweet.created_at,
            });
          }
        }
      }

      logger.info(`API search for "${keyword}": found ${communities.length} community references`);
    } catch (err: any) {
      if (err.code === 429) {
        logger.warn(`Rate limited on API search for "${keyword}", will retry later`);
      } else {
        logger.error(`API search error for "${keyword}": ${err.message}`);
      }
    }
  }

  return communities;
}

/**
 * Attempt to fetch community details by ID using the X API.
 * Note: X API community endpoints have limited availability.
 */
export async function getCommunityDetails(communityId: string): Promise<Community | null> {
  try {
    const api = getClient();
    // The communities endpoint is available on X API v2
    const response = await (api as any).v2.get(`communities/${communityId}`) as any;

    if (response?.data) {
      return {
        id: response.data.id,
        name: response.data.name || `Community ${communityId}`,
        description: response.data.description || "",
        memberCount: response.data.member_count,
        createdAt: response.data.created_at,
        url: `https://x.com/i/communities/${communityId}`,
      };
    }
  } catch (err: any) {
    logger.warn(`Could not fetch community ${communityId} details: ${err.message}`);
  }
  return null;
}
