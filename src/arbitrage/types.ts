export interface ExchangePrice {
  exchange: string;
  type: "CEX" | "DEX";
  price: number;
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  volume24h?: number;
  timestamp: number;
}

export interface ArbitrageOpportunity {
  symbol: string;
  buyExchange: ExchangePrice;
  sellExchange: ExchangePrice;
  priceDifference: number;
  percentageDifference: number;
}

export interface ArbitrageSummary {
  token: string;
  prices: ExchangePrice[];
  opportunities: ArbitrageOpportunity[];
  bestBuy: ExchangePrice;
  bestSell: ExchangePrice;
  maxSpread: number;
  maxSpreadPercent: number;
  timestamp: number;
}

export interface ExchangeAdapter {
  name: string;
  type: "CEX" | "DEX";
  fetchPrice(symbol: string, quoteAsset?: string): Promise<ExchangePrice | null>;
}
