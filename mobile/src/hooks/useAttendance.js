import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import * as Location from 'expo-location';

// Fetch attendance records for the logged‑in user
export const useAttendance = () => {
  return useQuery(['attendance'], async () => {
    const { data } = await api.get('/api/attendance');
    return data;
  }, {
    staleTime: 1000 * 60,
    retry: 1,
  });
};

// Mark attendance: obtains current location and posts to backend
export const useMarkAttendance = () => {
  const queryClient = useQueryClient();
  return useMutation(
    async () => {
      // Request permission and get location
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Location permission not granted');
      }
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      return api.post('/api/attendance/mark', { latitude, longitude });
    },
    {
      onSuccess: () => {
        // Refresh attendance list after marking
        queryClient.invalidateQueries(['attendance']);
      },
    },
  );
};

