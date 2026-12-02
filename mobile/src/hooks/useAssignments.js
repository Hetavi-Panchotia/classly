import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';

// Fetch assignments for the logged‑in user
export const useAssignments = () => {
  return useQuery(['assignments'], async () => {
    const { data } = await api.get('/api/assignments');
    return data;
  }, {
    staleTime: 1000 * 60,
    retry: 1,
  });
};

