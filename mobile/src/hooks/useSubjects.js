import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';

export const SUBJECTS_QUERY_KEY = ['subjects'];

export const useSubjects = () => {
  return useQuery({
    queryKey: SUBJECTS_QUERY_KEY,
    queryFn: async () => {
      const { data } = await api.get('/api/subjects');
      return data?.data?.subjects || [];
    },
    staleTime: 1000 * 60,
    retry: 1,
  });
};

export const useSubjectAssignments = (subjectId) => {
  return useQuery({
    queryKey: ['assignments', { subjectId }],
    queryFn: async () => {
      const { data } = await api.get('/api/assignments', {
        params: { subjectId },
      });
      return data?.data?.assignments || [];
    },
    enabled: Boolean(subjectId),
    staleTime: 1000 * 30,
    retry: 1,
  });
};

export const useSubjectAttendance = (subjectId) => {
  return useQuery({
    queryKey: ['attendance', 'subject', subjectId],
    queryFn: async () => {
      const { data } = await api.get(`/api/attendance/subject/${subjectId}`);
      return data?.data || { stats: { totalClasses: 0, presentCount: 0, absentCount: 0, percentage: 0 }, records: [] };
    },
    enabled: Boolean(subjectId),
    staleTime: 1000 * 30,
    retry: 1,
  });
};

export const useAddSubject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (newSubject) => {
      const { data } = await api.post('/api/subjects', newSubject);
      return data?.data?.subject || data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SUBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
  });
};

export const useUpdateSubject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }) => {
      const { data } = await api.put(`/api/subjects/${id}`, payload);
      return data?.data?.subject || data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: SUBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['assignments'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: ['attendance', 'subject', variables.id] });
      }
    },
  });
};

export const useDeleteSubject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { data } = await api.delete(`/api/subjects/${id}`);
      return data?.data || data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SUBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['assignments'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
  });
};
