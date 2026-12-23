import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';
import { ApiError } from '../api/client';
import { persistQueryCache } from './queryCache';

/** Bu statuslarda təkrar cəhdin mənası yoxdur — cavab dəyişməyəcək. */
const NO_RETRY_STATUSES = new Set([400, 401, 403, 404, 409, 422]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 24 * 60 * 60_000,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && NO_RETRY_STATUSES.has(error.status)) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      retry: false,
    },
  },
});

/** react-query şəbəkə vəziyyətini NetInfo-dan, fokus vəziyyətini AppState-dən bilsin. */
export function setupQueryManagers() {
  onlineManager.setEventListener(setOnline =>
    NetInfo.addEventListener(state => {
      setOnline(state.isConnected !== false);
    }),
  );

  const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
    focusManager.setFocused(status === 'active');
  });
  const stopPersisting = persistQueryCache(queryClient);
  return () => {
    subscription.remove();
    stopPersisting();
  };
}
