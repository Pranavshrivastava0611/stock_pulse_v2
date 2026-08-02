import WebSocket from 'ws';
import {
  subscribeSymbol,
  unsubscribeSymbol,
  getActiveSymbols,
} from '../services/priceService';
import { isSymbolHeldByAnyone } from '../services/portfolio';

/**
 * Subscription Manager
 *
 * Maintains a map of symbol -> Set<WebSocket client> to implement
 * per-symbol pub/sub. When a price update arrives for a symbol,
 * only clients subscribed to that symbol receive it.
 *
 * Also manages the upstream price feed subscriptions — ensuring
 * we only subscribe to a symbol once regardless of how many
 * clients hold it.
 */

// symbol -> set of WebSocket clients subscribed to that symbol
const symbolSubscriptions = new Map<string, Set<WebSocket>>();

// client -> set of symbols that client is subscribed to (inverse map for cleanup)
const clientSubscriptions = new Map<WebSocket, Set<string>>();

let instance: SubscriptionManager | null = null;

export class SubscriptionManager {
  /**
   * Register a client's subscription to a set of symbols.
   */
  subscribe(client: WebSocket, symbols: string[]): void {
    // Initialize client's subscription set if needed
    if (!clientSubscriptions.has(client)) {
      clientSubscriptions.set(client, new Set());
    }

    const clientSymbols = clientSubscriptions.get(client)!;

    for (const symbol of symbols) {
      const normalized = symbol.toUpperCase().trim();

      // Add client to symbol's subscriber set
      if (!symbolSubscriptions.has(normalized)) {
        symbolSubscriptions.set(normalized, new Set());
      }
      symbolSubscriptions.get(normalized)!.add(client);

      // Track in inverse map
      clientSymbols.add(normalized);

      // Ensure upstream price feed is active for this symbol
      subscribeSymbol(normalized);
    }

    console.log(
      `[ws] Client subscribed to ${symbols.length} symbols. ` +
      `Total unique symbols tracked: ${symbolSubscriptions.size}`
    );
  }

  /**
   * Unsubscribe a client from specific symbols.
   */
  unsubscribe(client: WebSocket, symbols: string[]): void {
    const clientSymbols = clientSubscriptions.get(client);
    if (!clientSymbols) return;

    for (const symbol of symbols) {
      const normalized = symbol.toUpperCase().trim();

      // Remove client from symbol's subscriber set
      const subscribers = symbolSubscriptions.get(normalized);
      if (subscribers) {
        subscribers.delete(client);

        // If no clients are subscribed to this symbol anymore,
        // check if we can unsubscribe from the upstream feed
        if (subscribers.size === 0) {
          symbolSubscriptions.delete(normalized);
          this.checkSymbolStillNeeded(normalized);
        }
      }

      clientSymbols.delete(normalized);
    }
  }

  /**
   * Remove a client entirely (on disconnect).
   */
  removeClient(client: WebSocket): void {
    const clientSymbols = clientSubscriptions.get(client);
    if (!clientSymbols) return;

    for (const symbol of clientSymbols) {
      const subscribers = symbolSubscriptions.get(symbol);
      if (subscribers) {
        subscribers.delete(client);
        if (subscribers.size === 0) {
          symbolSubscriptions.delete(symbol);
          this.checkSymbolStillNeeded(symbol);
        }
      }
    }

    clientSubscriptions.delete(client);
    console.log(`[ws] Client disconnected. Active symbols: ${symbolSubscriptions.size}`);
  }

  /**
   * Get all clients subscribed to a specific symbol.
   */
  getSubscribers(symbol: string): Set<WebSocket> {
    return symbolSubscriptions.get(symbol) || new Set();
  }

  /**
   * Ensure a symbol is being tracked in the price feed.
   * Called when a new BUY transaction introduces a new symbol.
   */
  ensureSymbolTracked(symbol: string): void {
    subscribeSymbol(symbol);
  }

  /**
   * Check if a symbol is still needed (held by any user).
   * If not, unsubscribe from the upstream price feed.
   */
  async checkSymbolStillNeeded(symbol: string): Promise<void> {
    const stillHeld = await isSymbolHeldByAnyone(symbol);
    if (!stillHeld) {
      console.log(`[ws] No users hold ${symbol} anymore, unsubscribing from price feed`);
      unsubscribeSymbol(symbol);
    }
  }

  /**
   * Get stats for debugging/logging.
   */
  getStats(): {
    activeSymbols: number;
    connectedClients: number;
    subscriptionPairs: number;
  } {
    let totalPairs = 0;
    for (const subscribers of symbolSubscriptions.values()) {
      totalPairs += subscribers.size;
    }

    return {
      activeSymbols: symbolSubscriptions.size,
      connectedClients: clientSubscriptions.size,
      subscriptionPairs: totalPairs,
    };
  }
}

export function getSubscriptionManager(): SubscriptionManager {
  if (!instance) {
    instance = new SubscriptionManager();
  }
  return instance;
}
