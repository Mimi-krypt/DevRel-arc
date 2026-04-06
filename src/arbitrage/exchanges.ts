import axios from "axios";
import { ExchangeAdapter, ExchangePrice } from "./types";

// ─── CEX Adapters ────────────────────────────────────────────────────────────

export class BinanceAdapter implements ExchangeAdapter {
  name = "Binance";
  type = "CEX" as const;

  async fetchPrice(symbol: string, quoteAsset = "USDT"): Promise<ExchangePrice | null> {
    try {
      const pair = `${symbol.toUpperCase()}${quoteAsset.toUpperCase()}`;
      const { data } = await axios.get(
        `https://api.binance.com/api/v3/ticker/24hr?symbol=${pair}`
      );
      return {
        exchange: this.name,
        type: this.type,
        price: parseFloat(data.lastPrice),
        symbol: pair,
        baseAsset: symbol.toUpperCase(),
        quoteAsset: quoteAsset.toUpperCase(),
        volume24h: parseFloat(data.quoteVolume),
        timestamp: Date.now(),
      };
    } catch {
      return null;
    }
  }
}

export class CoinbaseAdapter implements ExchangeAdapter {
  name = "Coinbase";
  type = "CEX" as const;

  async fetchPrice(symbol: string, quoteAsset = "USD"): Promise<ExchangePrice | null> {
    try {
      const pair = `${symbol.toUpperCase()}-${quoteAsset.toUpperCase()}`;
      const { data } = await axios.get(
        `https://api.exchange.coinbase.com/products/${pair}/ticker`
      );
      return {
        exchange: this.name,
        type: this.type,
        price: parseFloat(data.price),
        symbol: pair,
        baseAsset: symbol.toUpperCase(),
        quoteAsset: quoteAsset.toUpperCase(),
        volume24h: parseFloat(data.volume) * parseFloat(data.price),
        timestamp: Date.now(),
      };
    } catch {
      return null;
    }
  }
}

export class KrakenAdapter implements ExchangeAdapter {
  name = "Kraken";
  type = "CEX" as const;

  async fetchPrice(symbol: string, quoteAsset = "USD"): Promise<ExchangePrice | null> {
    try {
      const pair = `${symbol.toUpperCase()}${quoteAsset.toUpperCase()}`;
      const { data } = await axios.get(
        `https://api.kraken.com/0/public/Ticker?pair=${pair}`
      );
      if (data.error?.length > 0) return null;
      const key = Object.keys(data.result)[0];
      const ticker = data.result[key];
      return {
        exchange: this.name,
        type: this.type,
        price: parseFloat(ticker.c[0]),
        symbol: pair,
        baseAsset: symbol.toUpperCase(),
        quoteAsset: quoteAsset.toUpperCase(),
        volume24h: parseFloat(ticker.v[1]) * parseFloat(ticker.c[0]),
        timestamp: Date.now(),
      };
    } catch {
      return null;
    }
  }
}

export class KuCoinAdapter implements ExchangeAdapter {
  name = "KuCoin";
  type = "CEX" as const;

  async fetchPrice(symbol: string, quoteAsset = "USDT"): Promise<ExchangePrice | null> {
    try {
      const pair = `${symbol.toUpperCase()}-${quoteAsset.toUpperCase()}`;
      const { data } = await axios.get(
        `https://api.kucoin.com/api/v1/market/stats?symbol=${pair}`
      );
      if (!data.data) return null;
      return {
        exchange: this.name,
        type: this.type,
        price: parseFloat(data.data.last),
        symbol: pair,
        baseAsset: symbol.toUpperCase(),
        quoteAsset: quoteAsset.toUpperCase(),
        volume24h: parseFloat(data.data.volValue),
        timestamp: Date.now(),
      };
    } catch {
      return null;
    }
  }
}

export class BybitAdapter implements ExchangeAdapter {
  name = "Bybit";
  type = "CEX" as const;

  async fetchPrice(symbol: string, quoteAsset = "USDT"): Promise<ExchangePrice | null> {
    try {
      const pair = `${symbol.toUpperCase()}${quoteAsset.toUpperCase()}`;
      const { data } = await axios.get(
        `https://api.bybit.com/v5/market/tickers?category=spot&symbol=${pair}`
      );
      const ticker = data.result?.list?.[0];
      if (!ticker) return null;
      return {
        exchange: this.name,
        type: this.type,
        price: parseFloat(ticker.lastPrice),
        symbol: pair,
        baseAsset: symbol.toUpperCase(),
        quoteAsset: quoteAsset.toUpperCase(),
        volume24h: parseFloat(ticker.turnover24h),
        timestamp: Date.now(),
      };
    } catch {
      return null;
    }
  }
}

export class GateIOAdapter implements ExchangeAdapter {
  name = "Gate.io";
  type = "CEX" as const;

  async fetchPrice(symbol: string, quoteAsset = "USDT"): Promise<ExchangePrice | null> {
    try {
      const pair = `${symbol.toUpperCase()}_${quoteAsset.toUpperCase()}`;
      const { data } = await axios.get(
        `https://api.gateio.ws/api/v4/spot/tickers?currency_pair=${pair}`
      );
      if (!data?.[0]) return null;
      const ticker = data[0];
      return {
        exchange: this.name,
        type: this.type,
        price: parseFloat(ticker.last),
        symbol: pair,
        baseAsset: symbol.toUpperCase(),
        quoteAsset: quoteAsset.toUpperCase(),
        volume24h: parseFloat(ticker.quote_volume),
        timestamp: Date.now(),
      };
    } catch {
      return null;
    }
  }
}

// ─── DEX Adapter (via DexScreener) ──────────────────────────────────────────

export class DexScreenerAdapter implements ExchangeAdapter {
  name = "DexScreener";
  type = "DEX" as const;

  async fetchPrice(symbol: string): Promise<ExchangePrice | null> {
    // DexScreener returns multiple pairs — we return the highest-liquidity one
    // Use fetchAllPairs() for full DEX breakdown
    const pairs = await this.fetchAllPairs(symbol);
    return pairs.length > 0 ? pairs[0] : null;
  }

  async fetchAllPairs(symbol: string): Promise<ExchangePrice[]> {
    try {
      const { data } = await axios.get(
        `https://api.dexscreener.com/latest/dex/search?q=${symbol.toUpperCase()}`
      );
      if (!data.pairs?.length) return [];

      // Filter for pairs where the base token matches and quote is a stablecoin
      const stablecoins = ["USDT", "USDC", "BUSD", "DAI", "UST", "TUSD"];
      const relevantPairs = data.pairs
        .filter(
          (p: any) =>
            p.baseToken.symbol.toUpperCase() === symbol.toUpperCase() &&
            stablecoins.includes(p.quoteToken.symbol.toUpperCase())
        )
        .slice(0, 10); // Top 10 by liquidity (DexScreener sorts by default)

      return relevantPairs.map((p: any) => ({
        exchange: `${p.dexId} (${p.chainId})`,
        type: "DEX" as const,
        price: parseFloat(p.priceUsd),
        symbol: `${p.baseToken.symbol}/${p.quoteToken.symbol}`,
        baseAsset: p.baseToken.symbol.toUpperCase(),
        quoteAsset: "USD",
        volume24h: p.volume?.h24 ?? 0,
        timestamp: Date.now(),
      }));
    } catch {
      return [];
    }
  }
}

// ─── Factory ────────────────────────────────────────────────────────────────

export function getAllExchanges(): ExchangeAdapter[] {
  return [
    new BinanceAdapter(),
    new CoinbaseAdapter(),
    new KrakenAdapter(),
    new KuCoinAdapter(),
    new BybitAdapter(),
    new GateIOAdapter(),
    new DexScreenerAdapter(),
  ];
}
