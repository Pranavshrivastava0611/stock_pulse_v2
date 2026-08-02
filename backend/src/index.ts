import http from 'http';
import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { getSupabase } from './config/db';
import authRoutes from './routes/auth';
import transactionRoutes from './routes/transactions';
import portfolioRoutes from './routes/portfolio';
import summaryRoutes from './routes/summary';
import { initWebSocketServer } from './websocket/server';
import { startStaleDetection, shutdownPriceService, subscribeSymbol } from './services/priceService';
import { getAllActiveSymbols } from './services/portfolio';

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/transactions', transactionRoutes);
app.use('/portfolio', portfolioRoutes);
app.use('/summary', summaryRoutes);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize database connection & start server
async function startServer() {
  try {
    // Validate Supabase connection
    getSupabase();

    // Initialize WebSocket server
    initWebSocketServer(server);

    // Start background stale price detection
    startStaleDetection();

    // Startup active symbols subscription
    try {
      const symbols = await getAllActiveSymbols();
      console.log(`[server] Found ${symbols.length} active symbols in database to track.`);
      for (const symbol of symbols) {
        subscribeSymbol(symbol);
      }
    } catch (err) {
      console.warn('[server] Could not initialize initial active symbols from DB:', err);
    }

    server.listen(env.PORT, () => {
      console.log(`[server] StockPulse backend running on http://localhost:${env.PORT}`);
      console.log(`[server] WebSocket endpoint available at ws://localhost:${env.PORT}/ws/prices`);
    });
  } catch (err) {
    console.error('[server] Failed to start server:', err);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[server] SIGTERM received. Shutting down gracefully...');
  shutdownPriceService();
  server.close(() => {
    console.log('[server] Server closed.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('[server] SIGINT received. Shutting down gracefully...');
  shutdownPriceService();
  server.close(() => {
    console.log('[server] Server closed.');
    process.exit(0);
  });
});

startServer();
