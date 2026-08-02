import axios from 'axios';
import WebSocket from 'ws';
import { env } from '../config/env';

/**
 * Cached price entry.
 */
export interface PriceCacheEntry {
  price: number;
  timestamp: string;
  stale: boolean;
}

// In-memory price cache: symbol -> latest price data
const priceCache = new Map<string, PriceCacheEntry>();

// Active symbols being tracked
const activeSymbols = new Set<string>();

// Finnhub WebSocket connection
let finnhubWs: WebSocket | null = null;
let finnhubReconnectTimeout: NodeJS.Timeout | null = null;

// Alpha Vantage polling intervals
const pollIntervals = new Map<string, NodeJS.Timeout>();

// Mock polling intervals
const mockIntervals = new Map<string, NodeJS.Timeout>();

// Callback for price updates (set by the price publisher)
let onPriceUpdate: ((symbol: string, price: number, timestamp: string) => void) | null = null;

function startMockPoll(symbol: string): void {
  let basePrice = 100;
  const hash = symbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  if (symbol === 'AAPL') basePrice = 180;
  else if (symbol === 'MSFT') basePrice = 420;
  else if (symbol === 'GOOGL') basePrice = 175;
  else if (symbol === 'TSLA') basePrice = 170;
  else if (symbol === 'AMZN') basePrice = 185;
  else if (symbol === 'NVDA') basePrice = 900;
  else basePrice = 50 + (hash % 150);

  let currentPrice = basePrice;

  const triggerUpdate = () => {
    const changePercent = (Math.random() - 0.5) * 0.008; // -0.4% to +0.4%
    currentPrice = Math.max(1, currentPrice * (1 + changePercent));
    const ts = new Date().toISOString();

    priceCache.set(symbol, {
      price: parseFloat(currentPrice.toFixed(2)),
      timestamp: ts,
      stale: false,
    });

    if (onPriceUpdate) {
      onPriceUpdate(symbol, parseFloat(currentPrice.toFixed(2)), ts);
    }
  };

  triggerUpdate();
  const interval = setInterval(triggerUpdate, 3000);
  mockIntervals.set(symbol, interval);
}

function stopMockPoll(symbol: string): void {
  const interval = mockIntervals.get(symbol);
  if (interval) {
    clearInterval(interval);
    mockIntervals.delete(symbol);
  }
}

/**
 * Get the price cache (read-only access for routes).
 */
export function getPriceCache(): Map<string, PriceCacheEntry> {
  return priceCache;
}

/**
 * Register a callback that fires when any symbol's price updates.
 */
export function setOnPriceUpdate(
  callback: (symbol: string, price: number, timestamp: string) => void
): void {
  onPriceUpdate = callback;
}

/**
 * Subscribe to price updates for a symbol.
 * Deduplicates — if already tracking, does nothing.
 */
export function subscribeSymbol(symbol: string): void {
  if (activeSymbols.has(symbol)) return;

  activeSymbols.add(symbol);
  console.log(`[price] Subscribing to ${symbol} (total active: ${activeSymbols.size})`);

  const isKeyInvalid = !env.FINNHUB_API_KEY || env.FINNHUB_API_KEY === 'c0000000000000000000';

  if (isKeyInvalid) {
    startMockPoll(symbol);
  } else if (env.PRICE_PROVIDER === 'finnhub') {
    subscribeFinnnhub(symbol);
  } else {
    startAlphaVantagePoll(symbol);
  }
}

/**
 * Unsubscribe from price updates for a symbol.
 */
export function unsubscribeSymbol(symbol: string): void {
  if (!activeSymbols.has(symbol)) return;

  activeSymbols.delete(symbol);
  console.log(`[price] Unsubscribing from ${symbol} (total active: ${activeSymbols.size})`);

  const isKeyInvalid = !env.FINNHUB_API_KEY || env.FINNHUB_API_KEY === 'c0000000000000000000';

  if (isKeyInvalid) {
    stopMockPoll(symbol);
  } else if (env.PRICE_PROVIDER === 'finnhub') {
    unsubscribeFinnhub(symbol);
  } else {
    stopAlphaVantagePoll(symbol);
  }
}

/**
 * Get all actively tracked symbols.
 */
export function getActiveSymbols(): Set<string> {
  return activeSymbols;
}

// ─── Finnhub WebSocket ─────────────────────────────────────────────────────

function ensureFinnhubConnection(): void {
  if (finnhubWs && finnhubWs.readyState === WebSocket.OPEN) return;
  if (!env.FINNHUB_API_KEY) {
    console.warn('[price] No FINNHUB_API_KEY set, price feed disabled');
    return;
  }

  console.log('[price] Connecting to Finnhub WebSocket...');

  finnhubWs = new WebSocket(`wss://ws.finnhub.io?token=${env.FINNHUB_API_KEY}`);

  finnhubWs.on('open', () => {
    console.log('[price] Finnhub WebSocket connected');

    // Re-subscribe all active symbols
    for (const symbol of activeSymbols) {
      finnhubWs!.send(JSON.stringify({ type: 'subscribe', symbol }));
    }
  });

  finnhubWs.on('message', (data: WebSocket.Data) => {
    try {
      const msg = JSON.parse(data.toString());

      if (msg.type === 'trade' && Array.isArray(msg.data)) {
        // Finnhub sends an array of trades; use the latest for each symbol
        const latestBySymbol = new Map<string, { p: number; t: number }>();

        for (const trade of msg.data) {
          const existing = latestBySymbol.get(trade.s);
          if (!existing || trade.t > existing.t) {
            latestBySymbol.set(trade.s, { p: trade.p, t: trade.t });
          }
        }

        for (const [symbol, { p: price, t: timestamp }] of latestBySymbol) {
          const ts = new Date(timestamp).toISOString();

          priceCache.set(symbol, {
            price,
            timestamp: ts,
            stale: false,
          });

          if (onPriceUpdate) {
            onPriceUpdate(symbol, price, ts);
          }
        }
      }
    } catch (err) {
      // Ignore parse errors (e.g. ping messages)
    }
  });

  finnhubWs.on('close', () => {
    console.warn('[price] Finnhub WebSocket disconnected');
    finnhubWs = null;

    // Reconnect with backoff
    if (finnhubReconnectTimeout) clearTimeout(finnhubReconnectTimeout);
    finnhubReconnectTimeout = setTimeout(() => {
      if (activeSymbols.size > 0) {
        ensureFinnhubConnection();
      }
    }, 5000);
  });

  finnhubWs.on('error', (err) => {
    console.error('[price] Finnhub WebSocket error:', err.message);
  });
}

function subscribeFinnnhub(symbol: string): void {
  ensureFinnhubConnection();

  if (finnhubWs && finnhubWs.readyState === WebSocket.OPEN) {
    finnhubWs.send(JSON.stringify({ type: 'subscribe', symbol }));
  }
}

function unsubscribeFinnhub(symbol: string): void {
  if (finnhubWs && finnhubWs.readyState === WebSocket.OPEN) {
    finnhubWs.send(JSON.stringify({ type: 'unsubscribe', symbol }));
  }

  // If no more active symbols, close the connection
  if (activeSymbols.size === 0 && finnhubWs) {
    finnhubWs.close();
    finnhubWs = null;
  }
}

// ─── Alpha Vantage Polling ──────────────────────────────────────────────────

let alphaVantageBackoff = 1;

async function fetchAlphaVantagePrice(symbol: string): Promise<void> {
  if (!env.ALPHA_VANTAGE_API_KEY) {
    console.warn('[price] No ALPHA_VANTAGE_API_KEY set');
    return;
  }

  try {
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${env.ALPHA_VANTAGE_API_KEY}`;
    const response = await axios.get(url, { timeout: 10000 });

    const quote = response.data['Global Quote'];
    if (quote && quote['05. price']) {
      const price = parseFloat(quote['05. price']);
      const ts = new Date().toISOString();

      priceCache.set(symbol, {
        price,
        timestamp: ts,
        stale: false,
      });

      if (onPriceUpdate) {
        onPriceUpdate(symbol, price, ts);
      }

      // Reset backoff on success
      alphaVantageBackoff = 1;
    }

    // Handle rate limit
    if (response.data['Note'] || response.data['Information']) {
      console.warn(`[price] Alpha Vantage rate limited. Backing off ${alphaVantageBackoff}x`);
      alphaVantageBackoff = Math.min(alphaVantageBackoff * 2, 32);
    }
  } catch (err: any) {
    console.error(`[price] Alpha Vantage fetch error for ${symbol}:`, err.message);
    alphaVantageBackoff = Math.min(alphaVantageBackoff * 2, 32);

    // Mark existing price as stale
    const existing = priceCache.get(symbol);
    if (existing) {
      existing.stale = true;
    }
  }
}

function startAlphaVantagePoll(symbol: string): void {
  // Fetch immediately
  fetchAlphaVantagePrice(symbol);

  // Then poll at interval (with backoff)
  const interval = setInterval(
    () => fetchAlphaVantagePrice(symbol),
    env.PRICE_POLL_INTERVAL * alphaVantageBackoff
  );

  pollIntervals.set(symbol, interval);
}

function stopAlphaVantagePoll(symbol: string): void {
  const interval = pollIntervals.get(symbol);
  if (interval) {
    clearInterval(interval);
    pollIntervals.delete(symbol);
  }
}

// ─── Stale Detection ────────────────────────────────────────────────────────

const STALE_THRESHOLD_MS = 60_000;

/**
 * Periodically mark symbols as stale if no update received recently.
 */
export function startStaleDetection(): void {
  setInterval(() => {
    const now = Date.now();
    for (const [symbol, entry] of priceCache) {
      if (!entry.stale && now - new Date(entry.timestamp).getTime() > STALE_THRESHOLD_MS) {
        entry.stale = true;
        console.log(`[price] ${symbol} marked stale (no update in ${STALE_THRESHOLD_MS / 1000}s)`);

        // Notify clients about staleness
        if (onPriceUpdate) {
          onPriceUpdate(symbol, entry.price, entry.timestamp);
        }
      }
    }
  }, 10_000); // Check every 10 seconds
}

/**
 * Cleanup: close all connections and clear intervals.
 */
export function shutdownPriceService(): void {
  if (finnhubWs) {
    finnhubWs.close();
    finnhubWs = null;
  }
  if (finnhubReconnectTimeout) {
    clearTimeout(finnhubReconnectTimeout);
  }
  for (const interval of pollIntervals.values()) {
    clearInterval(interval);
  }
  pollIntervals.clear();
  for (const interval of mockIntervals.values()) {
    clearInterval(interval);
  }
  mockIntervals.clear();
  activeSymbols.clear();
}
