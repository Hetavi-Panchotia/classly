import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';

// Fetch dashboard data from the backend
export const useDashboard = () => {
  return useQuery(['dashboard'], async () => {
    const { data } = await api.get('/api/dashboard');
    return data;
  }, {
    staleTime: 1000 * 60, // 1 minute
    retry: 1,
  });
};

