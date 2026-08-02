-- StockPulse Complete Supabase Schema (RLS Disabled)
-- Run this script in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)

-- 1. Enable UUID generation extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Drop existing enum and tables if re-running
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS lots CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TYPE IF EXISTS transaction_type CASCADE;

-- 3. Create Transaction Type Enum
CREATE TYPE transaction_type AS ENUM ('BUY', 'SELL');

-- 4. Create Users Table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users (email);

-- 5. Create Lots Table (Holding Lots for FIFO Engine)
CREATE TABLE lots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  quantity NUMERIC(18, 6) NOT NULL CHECK (quantity >= 0),
  buy_price NUMERIC(18, 6) NOT NULL CHECK (buy_price >= 0),
  buy_date TIMESTAMPTZ NOT NULL,
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Critical Compound Index for FIFO Engine Query Path (oldest open buy lot first)
CREATE INDEX idx_lots_fifo ON lots (user_id, symbol, is_open, buy_date ASC);
CREATE INDEX idx_lots_user ON lots (user_id);
CREATE INDEX idx_lots_symbol ON lots (symbol);

-- 6. Create Transactions Table (Immutable Audit Log)
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  type transaction_type NOT NULL,
  quantity NUMERIC(18, 6) NOT NULL CHECK (quantity > 0),
  price NUMERIC(18, 6) NOT NULL CHECK (price >= 0),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  realized_pnl NUMERIC(18, 6),
  consumed_lots JSONB
);

CREATE INDEX idx_transactions_user_symbol ON transactions (user_id, symbol, timestamp DESC);
CREATE INDEX idx_transactions_user ON transactions (user_id);

-- 7. Disable Row Level Security (RLS) on all tables for direct backend service access
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE lots DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
