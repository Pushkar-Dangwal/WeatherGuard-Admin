import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type { User } from '../types';

export function useAuth() {
  const queryClient = useQueryClient();

  const {
    data: user,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async (): Promise<User | null> => {
      try {
        const { data } = await api.get<User>('/auth/me');
        return data;
      } catch {
        return null;
      }
    },
    retry: false,
    refetchOnMount: 'always',
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await api.get('/auth/logout');
    },
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'me'], null);
    },
  });

  return {
    user: user ?? null,
    isLoading,
    isAuthenticated: !!user && !isError,
    logout: logoutMutation.mutateAsync,
    refetch,
  };
}
