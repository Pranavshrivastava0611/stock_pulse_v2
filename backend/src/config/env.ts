import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  // Supabase
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',

  // Auth
  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-change-me',
  JWT_EXPIRY: process.env.JWT_EXPIRY || '7d',

  // Server
  PORT: parseInt(process.env.PORT || '3001', 10),

  // Price data
  PRICE_PROVIDER: (process.env.PRICE_PROVIDER || 'finnhub') as 'finnhub' | 'alphavantage',
  FINNHUB_API_KEY: process.env.FINNHUB_API_KEY || '',
  ALPHA_VANTAGE_API_KEY: process.env.ALPHA_VANTAGE_API_KEY || '',
  PRICE_POLL_INTERVAL: parseInt(process.env.PRICE_POLL_INTERVAL || '60000', 10),
};
