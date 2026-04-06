import { ExchangePrice, ArbitrageOpportunity, ArbitrageSummary } from "./types";
import { getAllExchanges, DexScreenerAdapter } from "./exchanges";

export async function fetchAllPrices(symbol: string): Promise<ExchangePrice[]> {
  const exchanges = getAllExchanges();
  const prices: ExchangePrice[] = [];

  const results = await Promise.allSettled(
    exchanges.map(async (exchange) => {
      if (exchange instanceof DexScreenerAdapter) {
        return exchange.fetchAllPairs(symbol);
      }
      const price = await exchange.fetchPrice(symbol);
      return price ? [price] : [];
    })
  );

  for (const result of results) {
    if (result.status === "fulfilled" && result.value) {
      prices.push(...result.value);
    }
  }

  return prices;
}

export function findArbitrageOpportunities(
  prices: ExchangePrice[]
): ArbitrageOpportunity[] {
  const opportunities: ArbitrageOpportunity[] = [];

  for (let i = 0; i < prices.length; i++) {
    for (let j = i + 1; j < prices.length; j++) {
      const a = prices[i];
      const b = prices[j];

      const [low, high] = a.price < b.price ? [a, b] : [b, a];
      const diff = high.price - low.price;
      const pct = (diff / low.price) * 100;

      if (pct > 0.1) {
        opportunities.push({
          symbol: a.baseAsset,
          buyExchange: low,
          sellExchange: high,
          priceDifference: diff,
          percentageDifference: pct,
        });
      }
    }
  }

  return opportunities.sort(
    (a, b) => b.percentageDifference - a.percentageDifference
  );
}

export async function generateSummary(
  token: string
): Promise<ArbitrageSummary> {
  const prices = await fetchAllPrices(token);

  if (prices.length === 0) {
    return {
      token: token.toUpperCase(),
      prices: [],
      opportunities: [],
      bestBuy: null as any,
      bestSell: null as any,
      maxSpread: 0,
      maxSpreadPercent: 0,
      timestamp: Date.now(),
    };
  }

  const sorted = [...prices].sort((a, b) => a.price - b.price);
  const bestBuy = sorted[0];
  const bestSell = sorted[sorted.length - 1];
  const maxSpread = bestSell.price - bestBuy.price;
  const maxSpreadPercent = (maxSpread / bestBuy.price) * 100;

  const opportunities = findArbitrageOpportunities(prices);

  return {
    token: token.toUpperCase(),
    prices: sorted,
    opportunities,
    bestBuy,
    bestSell,
    maxSpread,
    maxSpreadPercent,
    timestamp: Date.now(),
  };
}

export function formatSummary(summary: ArbitrageSummary): string {
  const lines: string[] = [];
  const divider = "═".repeat(60);

  lines.push(divider);
  lines.push(`  ARBITRAGE REPORT: ${summary.token}`);
  lines.push(`  ${new Date(summary.timestamp).toLocaleString()}`);
  lines.push(divider);

  if (summary.prices.length === 0) {
    lines.push("  No prices found for this token.");
    lines.push(divider);
    return lines.join("\n");
  }

  // Price table
  lines.push("");
  lines.push("  PRICES ACROSS EXCHANGES:");
  lines.push("  " + "-".repeat(56));
  lines.push(
    `  ${"Exchange".padEnd(28)} ${"Price (USD)".padStart(14)} ${"Type".padStart(6)}`
  );
  lines.push("  " + "-".repeat(56));

  for (const p of summary.prices) {
    const name = p.exchange.length > 26 ? p.exchange.slice(0, 24) + ".." : p.exchange;
    lines.push(
      `  ${name.padEnd(28)} $${p.price.toFixed(6).padStart(13)} ${p.type.padStart(6)}`
    );
  }

  lines.push("  " + "-".repeat(56));
  lines.push("");

  // Spread summary
  lines.push("  SPREAD SUMMARY:");
  lines.push(`    Lowest price:  $${summary.bestBuy.price.toFixed(6)} on ${summary.bestBuy.exchange}`);
  lines.push(`    Highest price: $${summary.bestSell.price.toFixed(6)} on ${summary.bestSell.exchange}`);
  lines.push(`    Max spread:    $${summary.maxSpread.toFixed(6)} (${summary.maxSpreadPercent.toFixed(4)}%)`);
  lines.push("");

  // Top opportunities
  if (summary.opportunities.length > 0) {
    lines.push("  TOP ARBITRAGE OPPORTUNITIES:");
    lines.push("  " + "-".repeat(56));
    const top = summary.opportunities.slice(0, 10);
    for (const opp of top) {
      lines.push(
        `    Buy on ${opp.buyExchange.exchange} @ $${opp.buyExchange.price.toFixed(6)}`
      );
      lines.push(
        `    Sell on ${opp.sellExchange.exchange} @ $${opp.sellExchange.price.toFixed(6)}`
      );
      lines.push(
        `    Spread: $${opp.priceDifference.toFixed(6)} (${opp.percentageDifference.toFixed(4)}%)`
      );
      lines.push("");
    }
  } else {
    lines.push("  No significant arbitrage opportunities found (>0.1% spread).");
    lines.push("");
  }

  lines.push(divider);
  return lines.join("\n");
}
