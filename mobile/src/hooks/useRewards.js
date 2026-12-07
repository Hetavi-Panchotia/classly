import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';

export const REWARDS_QUERY_KEY = ['rewards'];

export const useRewardsSummary = () => {
  return useQuery({
    queryKey: [...REWARDS_QUERY_KEY, 'summary'],
    queryFn: async () => {
      const { data } = await api.get('/api/rewards/summary');
      return (
        data?.data || {
          totalXp: 0,
          currentBadge: null,
          nextBadge: null,
          progress: {
            currentXp: 0,
            nextMilestoneXp: 10,
            remainingXp: 10,
            progressPercent: 0,
            allUnlocked: false,
          },
          badges: [],
          recentActivity: [],
        }
      );
    },
    staleTime: 1000 * 30,
    retry: 1,
  });
};

export default useRewardsSummary;

