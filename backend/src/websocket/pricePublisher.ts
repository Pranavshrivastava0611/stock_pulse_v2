import WebSocket from 'ws';
import { getPriceCache, setOnPriceUpdate } from '../services/priceService';
import { getSubscriptionManager } from './subscriptionManager';

/**
 * Price Publisher
 *
 * Connects the price service (upstream data) to the subscription manager
 * (client connections). When a price update arrives, it fans out the
 * diff-only message to subscribed clients.
 */
export function initPricePublisher(): void {
  const subManager = getSubscriptionManager();
  const priceCache = getPriceCache();

  setOnPriceUpdate((symbol: string, price: number, timestamp: string) => {
    const subscribers = subManager.getSubscribers(symbol);

    if (subscribers.size === 0) return;

    const cached = priceCache.get(symbol);
    const message = JSON.stringify({
      type: 'price_update',
      symbol,
      price,
      timestamp,
      stale: cached?.stale ?? false,
    });

    let delivered = 0;
    for (const client of subscribers) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
        delivered++;
      }
    }

    if (delivered > 0) {
      // Only log occasionally to avoid spam
      const now = Date.now();
      if (!lastLogTime || now - lastLogTime > 10_000) {
        console.log(
          `[ws] Price update: ${symbol} = ${price} → ${delivered} client(s)`
        );
        lastLogTime = now;
      }
    }
  });

  console.log('[ws] Price publisher initialized');
}

let lastLogTime: number | null = null;
