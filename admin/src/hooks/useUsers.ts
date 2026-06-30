import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { useAuth } from './useAuth';
import type {
  AlertLog,
  AlertSchedule,
  PaginatedResponse,
  User,
  UserRole,
  UserStatus,
  WeatherData,
} from '../types';

interface UsersQueryParams {
  status?: UserStatus;
  page?: number;
  limit?: number;
}

export function useUsers(params: UsersQueryParams = {}) {
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: async (): Promise<PaginatedResponse<User>> => {
      const { data } = await api.get<PaginatedResponse<User>>('/admin/users', {
        params,
      });
      return data;
    },
  });
}

export function useApproveUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.patch<User>(
        `/admin/users/${userId}/approve`,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useRejectUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.patch<User>(`/admin/users/${userId}/reject`);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      role,
    }: {
      userId: string;
      role: UserRole;
    }) => {
      const { data } = await api.patch<User>(`/admin/users/${userId}/role`, {
        role,
      });
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      await api.delete(`/admin/users/${userId}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useSendCurrentWeather() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.patch<AlertLog>(
        `/admin/users/${userId}/send-current-weather`,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'alert-logs'] });
    },
  });
}

export function useCurrentWeather() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['alerts', 'current-weather', user?.location?.city],
    queryFn: async (): Promise<WeatherData> => {
      if (!user?.location) {
        throw new Error('No location set');
      }
      
      const apiKey = import.meta.env.VITE_WEATHERAPI_KEY || '';
      const q = `${user.location.lat},${user.location.lon}`;
      const url = `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${encodeURIComponent(q)}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch weather');
      }
      
      const data = await response.json();
      const windSpeedMps = data.current.wind_kph / 3.6;
      
      return {
        city: data.location.name || user.location.city,
        temperature: Math.round(data.current.temp_c),
        condition: data.current.condition.text,
        windSpeed: Math.round(windSpeedMps * 10) / 10,
        description: data.current.condition.text,
        conditionCode: data.current.condition.code,
      };
    },
    enabled: !!user?.location,
    refetchOnWindowFocus: false,
    retry: true,
    retryDelay: 10000,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAlertLogs(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['admin', 'alert-logs', page, limit],
    queryFn: async (): Promise<PaginatedResponse<AlertLog>> => {
      const { data } = await api.get<PaginatedResponse<AlertLog>>(
        '/admin/alert-logs',
        { params: { page, limit } },
      );
      return data;
    },
  });
}

export function useRequestAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (location: { city: string; lat: number; lon: number }) => {
      const { data } = await api.post<User>('/users/request-access', location);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
  });
}
