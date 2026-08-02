import { getSupabase } from '../config/db';
import { computeUnrealizedPnL, LotInput } from './fifo';
import { getPriceCache } from './priceService';
import type { LotRow } from '../types/database';

/**
 * Get all unique symbols currently held by any user.
 * Used at startup to initialize price feed subscriptions.
 */
export async function getAllActiveSymbols(): Promise<string[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from('lots')
    .select('symbol')
    .eq('is_open', true);

  if (error || !data) {
    console.error('[portfolio] Failed to fetch active symbols:', error);
    return [];
  }

  // Deduplicate
  const symbols = new Set(data.map((lot) => lot.symbol));
  return Array.from(symbols);
}

/**
 * Get all unique symbols held by a specific user.
 */
export async function getUserSymbols(userId: string): Promise<string[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from('lots')
    .select('symbol')
    .eq('user_id', userId)
    .eq('is_open', true);

  if (error || !data) {
    return [];
  }

  const symbols = new Set(data.map((lot) => lot.symbol));
  return Array.from(symbols);
}

/**
 * Check if any user still holds a particular symbol.
 */
export async function isSymbolHeldByAnyone(symbol: string): Promise<boolean> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from('lots')
    .select('id')
    .eq('symbol', symbol)
    .eq('is_open', true)
    .limit(1);

  if (error || !data) return false;
  return data.length > 0;
}
