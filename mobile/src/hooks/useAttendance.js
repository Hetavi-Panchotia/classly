import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import api from '../api/axios';

export const ATTENDANCE_QUERY_KEY = ['attendance'];

export const useAttendance = (filters = {}) => {
  const params = {};
  if (filters.subjectId && filters.subjectId !== 'All') params.subjectId = filters.subjectId;
  if (filters.startDate) params.startDate = filters.startDate;
  if (filters.endDate) params.endDate = filters.endDate;

  return useQuery({
    queryKey: [...ATTENDANCE_QUERY_KEY, 'records', params],
    queryFn: async () => {
      const { data } = await api.get('/api/attendance', { params });
      return data?.data?.records || [];
    },
    staleTime: 1000 * 30,
    retry: 1,
  });
};

export const useAttendanceSummary = () => {
  return useQuery({
    queryKey: [...ATTENDANCE_QUERY_KEY, 'summary'],
    queryFn: async () => {
      const { data } = await api.get('/api/attendance/summary');
      return (
        data?.data || {
          overall: { totalClasses: 0, presentCount: 0, absentCount: 0, percentage: 0 },
          subjectBreakdown: [],
        }
      );
    },
    staleTime: 1000 * 30,
    retry: 1,
  });
};

const tryCaptureLocation = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return { location: null, permissionStatus: status };
    }

    const position = await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Location timeout')), 4500)
      ),
    ]).catch(async () => Location.getLastKnownPositionAsync());

    if (
      position?.coords &&
      typeof position.coords.latitude === 'number' &&
      typeof position.coords.longitude === 'number'
    ) {
      return {
        location: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        },
        permissionStatus: 'granted',
      };
    }
    return { location: null, permissionStatus: 'granted' };
  } catch {
    return { location: null, permissionStatus: 'unavailable' };
  }
};

export const useMarkAttendance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ subjectId, status, date, captureLocation = true }) => {
      let locationResult = { location: null, permissionStatus: 'skipped' };
      if (captureLocation) {
        locationResult = await tryCaptureLocation();
      }

      const payload = {
        subjectId,
        status,
        date: date || new Date().toISOString(),
        ...(locationResult.location ? { location: locationResult.location } : {}),
      };

      const { data } = await api.post('/api/attendance', payload);
      return {
        attendance: data?.data?.attendance || data,
        locationCaptured: Boolean(locationResult.location),
        permissionStatus: locationResult.permissionStatus,
      };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ATTENDANCE_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (variables?.subjectId) {
        queryClient.invalidateQueries({
          queryKey: ['attendance', 'subject', variables.subjectId],
        });
      }
    },
  });
};
