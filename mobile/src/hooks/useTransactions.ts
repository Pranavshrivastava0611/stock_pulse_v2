import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export interface AddTransactionPayload {
  symbol: string;
  type: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  date?: string;
}

export function useTransactions(symbol?: string) {
  return useQuery({
    queryKey: ['transactions', symbol],
    queryFn: async () => {
      if (!symbol) return null;
      const response = await api.get(`/transactions/${symbol}`);
      return response.data;
    },
    enabled: !!symbol,
  });
}

export function useAddTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddTransactionPayload) => {
      const response = await api.post('/transactions', payload);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['portfolio'] });
      queryClient.invalidateQueries({ queryKey: ['portfolio-summary'] });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.symbol] });
    },
  });
}
