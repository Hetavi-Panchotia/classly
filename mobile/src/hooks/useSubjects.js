import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';

// Fetch subjects for the logged‑in user
export const useSubjects = () => {
  return useQuery(['subjects'], async () => {
    const { data } = await api.get('/api/subjects');
    return data;
  }, {
    staleTime: 1000 * 60,
    retry: 1,
  });
};

// Add a new subject
export const useAddSubject = () => {
  const queryClient = useQueryClient();
  return useMutation((newSubject) => api.post('/api/subjects', newSubject), {
    onSuccess: () => queryClient.invalidateQueries(['subjects']),
  });
};

// Update an existing subject (expects {id, ...payload})
export const useUpdateSubject = () => {
  const queryClient = useQueryClient();
  return useMutation(({ id, ...payload }) => api.put(`/api/subjects/${id}`, payload), {
    onSuccess: () => queryClient.invalidateQueries(['subjects']),
  });
};

// Delete a subject by id
export const useDeleteSubject = () => {
  const queryClient = useQueryClient();
  return useMutation((id) => api.delete(`/api/subjects/${id}`), {
    onSuccess: () => queryClient.invalidateQueries(['subjects']),
  });
};
