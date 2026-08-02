# StockPulse — Real-Time Portfolio Tracker

A React Native mobile app built with Expo SDK 52+ and Node.js that tracks stock portfolios using **live price data pushed over WebSockets** and **FIFO cost-basis P&L calculation**.

---

## 🌟 Key Features

1. **FIFO Cost-Basis Engine**
   - Tracks stock purchases as individual lots (`buyDate`, `quantity`, `buyPrice`).
   - When selling stocks, open lots are consumed in strict **First-In, First-Out (oldest first)** order.
   - Calculates exact **Realized P&L** on sold lots and **Unrealized P&L** on open lots against live market prices.
   - Handles partial lot consumption and multi-lot spanning sales.

2. **Per-Symbol WebSocket Pub/Sub Architecture**
   - Single upstream WebSocket stream per unique stock symbol across all users (deduplicated).
   - Per-symbol pub/sub map (`symbol -> Set<client>`). Pushes minimal price diffs (`{ symbol, price, timestamp, stale }`) only to clients holding that symbol.
   - Automatically marks data as **stale** if no update is received in >60 seconds.

3. **Departure Board Split-Flap Animation**
   - Live price updates trigger a 3D mechanical split-flap digit flip animation driven by Reanimated 3 on the UI thread.

4. **Strict Premium Monochrome UI**
   - `#0A0A0A` OLED dark background with `#F4F4F2` primary text and `#1E1E1C` hairline dividers.
   - Zero color accents — gain/loss denoted via `▲`/`▼` glyphs and font weight (`500` medium for gains, `400` regular for losses).
   - Two font families: `IBMPlexMono` for numerals/prices/quantities/P&L and `Inter` for UI chrome.
   - No card wrappers with soft shadows, no emoji.

---

## 🛠 Tech Stack

- **Mobile App**: React Native (Expo SDK 52, Managed Workflow, Hermes Engine, Expo Router v4)
- **State & Caching**: Zustand (Client state), TanStack React Query (REST caching)
- **Animations**: `react-native-reanimated` 3.x
- **Charts**: `react-native-chart-kit` & `react-native-svg`
- **Backend**: Node.js, Express, TypeScript, `ws` (WebSocket server)
- **Database**: Supabase (PostgreSQL)
- **Auth**: Custom JWT stored in Expo `SecureStore`
- **Price Feed**: Finnhub WebSocket API (with Alpha Vantage polling fallback)
- **Testing**: Vitest for FIFO cost-basis unit testing

---

## 📂 Project Structure

```
stock pulse/
├── backend/
│   ├── supabase/
│   │   └── migrations/
│   │       └── 001_initial_schema.sql  # Supabase PostgreSQL schema & compound indexes
│   ├── src/
│   │   ├── config/                     # Supabase client & environment configuration
│   │   ├── services/
│   │   │   ├── fifo.ts                 # Pure FIFO cost-basis engine
│   │   │   ├── priceService.ts         # Upstream price feed service (Finnhub / Alpha Vantage)
│   │   │   └── portfolio.ts            # DB aggregation service
│   │   ├── routes/                     # REST API (/auth, /transactions, /portfolio, /summary)
│   │   ├── websocket/                  # WebSocket server, subscription manager, price publisher
│   │   └── index.ts                    # Express server entry point
│   └── tests/
│       └── fifo.test.ts                # FIFO engine unit test suite
│
├── mobile/
│   ├── app/                            # Expo Router screens
│   │   ├── _layout.tsx                 # Root layout & custom fonts loading
│   │   ├── (auth)/                     # Login & Signup screens
│   │   ├── (tabs)/                     # Tab navigator (Portfolio, Summary, Add Transaction)
│   │   └── symbol/[symbol].tsx         # Symbol detail screen (Lots & Transaction log)
│   └── src/
│       ├── components/                 # SplitFlapDigit, SplitFlapPrice, HoldingRow, AllocationChart
│       ├── store/                      # Zustand stores (authStore & portfolioStore)
│       ├── hooks/                      # useWebSocket & React Query hooks
│       ├── services/                   # Axios API client
│       ├── theme/                      # Monochrome colors, typography & spacing
│       └── utils/                      # Currency, percent & date formatting
│
└── README.md
```

---

## 🚀 Quick Start & Setup

### 1. Database Setup (Supabase)

Execute the SQL script in `backend/supabase/migrations/001_initial_schema.sql` using the **Supabase SQL Editor**:

```sql
-- StockPulse Complete Supabase Schema (RLS Disabled)
-- Paste and run this script in your Supabase SQL Editor

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS lots CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TYPE IF EXISTS transaction_type CASCADE;

CREATE TYPE transaction_type AS ENUM ('BUY', 'SELL');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

-- Critical Compound Index for FIFO Engine Query Path
CREATE INDEX idx_lots_fifo ON lots (user_id, symbol, is_open, buy_date ASC);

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

-- Disable Row Level Security (RLS) for all tables
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE lots DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
```

### 2. Backend Setup

```bash
cd backend

# Create .env file with your credentials
cp .env.example .env

# Install dependencies
npm install

# Start development server
npm run dev
```

The Express API will run on `http://localhost:3001` and the WebSocket endpoint on `ws://localhost:3001/ws/prices`.

### 3. Run Backend Unit Tests

Verify the FIFO cost-basis calculation engine:

```bash
cd backend
npm test
```

### 4. Mobile App Setup

```bash
cd mobile

# Install dependencies
npm install

# Start Expo development server
npx expo start
```

Press `i` for iOS Simulator, `a` for Android Emulator, or scan the QR code with the Expo Go app.

---

## 📡 API Endpoints

### Authentication
- `POST /auth/signup` — Register user, returns JWT
- `POST /auth/login` — Authenticate user, returns JWT

### Portfolio & Transactions
- `GET /portfolio` — Get open lots grouped by symbol with live prices & unrealized P&L
- `GET /summary` — Get total portfolio value, unrealized P&L, all-time realized P&L & allocation breakdown
- `POST /transactions` — Record a BUY or SELL order (triggers FIFO engine on sell)
- `GET /transactions/:symbol` — Get open lots and full transaction audit log for a symbol

### WebSocket Stream
- `WS /ws/prices?token=<JWT>`
- Send: `{ "action": "subscribe", "symbols": ["AAPL", "TSLA"] }`
- Receive: `{ "type": "price_update", "symbol": "AAPL", "price": 182.50, "timestamp": "...", "stale": false }`

---

## 📄 License

ISC License. Built for real-time stock portfolio tracking with exact cost-basis accounting.
