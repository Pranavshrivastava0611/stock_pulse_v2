import { Server as HTTPServer } from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { getSubscriptionManager } from './subscriptionManager';
import { initPricePublisher } from './pricePublisher';
import { getUserSymbols } from '../services/portfolio';
import { AuthPayload } from '../middleware/auth';

/**
 * Initialize the WebSocket server attached to the HTTP server.
 *
 * Client protocol:
 *   - Connect to ws://host/ws/prices?token=<JWT>
 *   - Send: { "action": "subscribe", "symbols": ["AAPL", "GOOGL"] }
 *   - Send: { "action": "unsubscribe", "symbols": ["AAPL"] }
 *   - Receive: { "type": "price_update", "symbol": "AAPL", "price": 150.25, "timestamp": "...", "stale": false }
 *   - Receive: { "type": "subscribed", "symbols": ["AAPL", "GOOGL"] }
 *   - Receive: { "type": "error", "message": "..." }
 */
export function initWebSocketServer(httpServer: HTTPServer): WebSocketServer {
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/prices',
  });

  // Initialize the price publisher (bridges upstream prices to clients)
  initPricePublisher();

  const subManager = getSubscriptionManager();

  wss.on('connection', async (ws: WebSocket, req) => {
    // Authenticate via query string token
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const token = url.searchParams.get('token');

    if (!token) {
      ws.send(JSON.stringify({ type: 'error', message: 'Authentication required. Pass token as query parameter.' }));
      ws.close(1008, 'Authentication required');
      return;
    }

    let user: AuthPayload;
    try {
      user = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid or expired token.' }));
      ws.close(1008, 'Invalid token');
      return;
    }

    console.log(`[ws] Client connected: ${user.email}`);

    // Auto-subscribe to user's held symbols
    try {
      const userSymbols = await getUserSymbols(user.userId);
      if (userSymbols.length > 0) {
        subManager.subscribe(ws, userSymbols);
        ws.send(JSON.stringify({
          type: 'subscribed',
          symbols: userSymbols,
        }));
      }
    } catch (err) {
      console.error('[ws] Error fetching user symbols:', err);
    }

    // Handle messages from client
    ws.on('message', (data: WebSocket.Data) => {
      try {
        const msg = JSON.parse(data.toString());

        if (msg.action === 'subscribe' && Array.isArray(msg.symbols)) {
          subManager.subscribe(ws, msg.symbols);
          ws.send(JSON.stringify({
            type: 'subscribed',
            symbols: msg.symbols,
          }));
        } else if (msg.action === 'unsubscribe' && Array.isArray(msg.symbols)) {
          subManager.unsubscribe(ws, msg.symbols);
          ws.send(JSON.stringify({
            type: 'unsubscribed',
            symbols: msg.symbols,
          }));
        } else {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Unknown action. Use { action: "subscribe"|"unsubscribe", symbols: [...] }',
          }));
        }
      } catch {
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Invalid JSON message.',
        }));
      }
    });

    // Cleanup on disconnect
    ws.on('close', () => {
      subManager.removeClient(ws);
      console.log(`[ws] Client disconnected: ${user.email}`);
    });

    ws.on('error', (err) => {
      console.error(`[ws] Client error (${user.email}):`, err.message);
      subManager.removeClient(ws);
    });

    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'WebSocket connected successfully.',
    }));
  });

  // Periodic stats logging
  setInterval(() => {
    const stats = subManager.getStats();
    if (stats.connectedClients > 0) {
      console.log(
        `[ws] Stats: ${stats.connectedClients} clients, ` +
        `${stats.activeSymbols} symbols, ${stats.subscriptionPairs} subscriptions`
      );
    }
  }, 30_000);

  console.log('[ws] WebSocket server initialized on /ws/prices');
  return wss;
}
