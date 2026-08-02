import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { usePortfolioStore } from '../store/portfolioStore';
import { WS_BASE_URL } from '../services/api';

export function useWebSocket() {
  const token = useAuthStore((state) => state.token);
  const updatePriceDiff = usePortfolioStore((state) => state.updatePriceDiff);
  const holdings = usePortfolioStore((state) => state.holdings);

  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!token) return;

    function connect() {
      const url = `${WS_BASE_URL}/ws/prices?token=${token}`;
      console.log('[mobile-ws] Connecting to:', url);

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[mobile-ws] Connected');
        setIsConnected(true);

        // Subscribe to current held symbols
        const symbols = holdings.map((h) => h.symbol);
        if (symbols.length > 0) {
          ws.send(JSON.stringify({ action: 'subscribe', symbols }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === 'price_update') {
            updatePriceDiff(msg.symbol, msg.price, msg.timestamp, msg.stale);
          }
        } catch (err) {
          // Parse error
        }
      };

      ws.onclose = () => {
        console.log('[mobile-ws] Disconnected');
        setIsConnected(false);

        // Auto-reconnect after 3s
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 3000);
      };

      ws.onerror = (err) => {
        console.warn('[mobile-ws] Error:', err);
      };
    }

    connect();

    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [token]);

  // Resubscribe when holdings list changes
  useEffect(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const symbols = holdings.map((h) => h.symbol);
      if (symbols.length > 0) {
        wsRef.current.send(JSON.stringify({ action: 'subscribe', symbols }));
      }
    }
  }, [holdings]);

  return { isConnected };
}
