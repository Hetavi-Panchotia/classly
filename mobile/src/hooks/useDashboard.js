import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';

export const DASHBOARD_QUERY_KEY = ['dashboard'];

export const useDashboard = () => {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: async () => {
      const { data } = await api.get('/api/dashboard');
      return data?.data || data;
    },
    staleTime: 1000 * 60,
    retry: 1,
  });
};

export default useDashboard;
