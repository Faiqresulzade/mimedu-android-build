import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ksqApi } from '../api';
import { queryKeys } from '../lib/queryKeys';
import type { KsqTest } from '../types';
import { useAuth } from './useAuth';

/** KSQ testləri (açarlar) — bütün KSQ ekranları eyni keşi paylaşır. */
export function useKsqTests() {
  const { canPublishResources } = useAuth();
  const client = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.ksqTests, queryFn: ksqApi.tests, enabled: canPublishResources });

  const upsert = (test: KsqTest) =>
    client.setQueryData<KsqTest[]>(queryKeys.ksqTests, current => {
      const list = current ?? [];
      return list.some(t => t.id === test.id) ? list.map(t => (t.id === test.id ? test : t)) : [...list, test];
    });

  const remove = (id: string) => {
    client.setQueryData<KsqTest[]>(queryKeys.ksqTests, current => (current ?? []).filter(t => t.id !== id));
    client.invalidateQueries({ queryKey: ['ksq', 'results'] });
  };

  return { query, tests: query.data ?? [], upsert, remove };
}
