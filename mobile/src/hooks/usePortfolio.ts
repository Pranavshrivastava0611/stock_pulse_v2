import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { usePortfolioStore } from '../store/portfolioStore';

export function usePortfolio() {
  const setPortfolioData = usePortfolioStore((state) => state.setPortfolioData);

  return useQuery({
    queryKey: ['portfolio'],
    queryFn: async () => {
      const response = await api.get('/portfolio');
      setPortfolioData(response.data);
      return response.data;
    },
    refetchOnWindowFocus: false,
    staleTime: 30000,
  });
}

export function usePortfolioSummary() {
  return useQuery({
    queryKey: ['portfolio-summary'],
    queryFn: async () => {
      const response = await api.get('/summary');
      return response.data;
    },
    refetchOnWindowFocus: false,
    staleTime: 30000,
  });
}
