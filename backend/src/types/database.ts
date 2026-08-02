/**
 * Supabase Database type definitions.
 *
 * These types mirror the PostgreSQL schema and give us full type safety
 * on all Supabase queries. Generated manually to match the migration.
 */

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          password_hash: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          password_hash: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          password_hash?: string;
          created_at?: string;
        };
      };
      lots: {
        Row: {
          id: string;
          user_id: string;
          symbol: string;
          quantity: number;
          buy_price: number;
          buy_date: string;
          is_open: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          symbol: string;
          quantity: number;
          buy_price: number;
          buy_date: string;
          is_open?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          symbol?: string;
          quantity?: number;
          buy_price?: number;
          buy_date?: string;
          is_open?: boolean;
          created_at?: string;
        };
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          symbol: string;
          type: 'BUY' | 'SELL';
          quantity: number;
          price: number;
          timestamp: string;
          realized_pnl: number | null;
          consumed_lots: ConsumedLotEntry[] | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          symbol: string;
          type: 'BUY' | 'SELL';
          quantity: number;
          price: number;
          timestamp?: string;
          realized_pnl?: number | null;
          consumed_lots?: ConsumedLotEntry[] | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          symbol?: string;
          type?: 'BUY' | 'SELL';
          quantity?: number;
          price?: number;
          timestamp?: string;
          realized_pnl?: number | null;
          consumed_lots?: ConsumedLotEntry[] | null;
        };
      };
    };
    Views: {};
    Functions: {};
    Enums: {
      transaction_type: 'BUY' | 'SELL';
    };
  };
}

export interface ConsumedLotEntry {
  lot_id: string;
  quantity_consumed: number;
  cost_basis: number;
}

// Convenience type aliases
export type UserRow = Database['public']['Tables']['users']['Row'];
export type LotRow = Database['public']['Tables']['lots']['Row'];
export type TransactionRow = Database['public']['Tables']['transactions']['Row'];
export type LotInsert = Database['public']['Tables']['lots']['Insert'];
export type TransactionInsert = Database['public']['Tables']['transactions']['Insert'];
