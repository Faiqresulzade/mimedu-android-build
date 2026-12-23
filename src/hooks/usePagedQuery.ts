import { useMemo } from 'react';
import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';
import type { PagedResult } from '../types';

export const PAGE_SIZE = 20;

/** `PagedResult<T>` qaytaran endpoint-lər üçün infinite scroll. */
export function usePagedQuery<T>(
  queryKey: QueryKey,
  fetchPage: (page: number, pageSize: number) => Promise<PagedResult<T>>,
) {
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchPage(pageParam, PAGE_SIZE),
    getNextPageParam: last => (last.page < last.totalPages ? last.page + 1 : undefined),
  });

  const items = useMemo(() => query.data?.pages.flatMap(page => page.items) ?? [], [query.data]);
  const totalCount = query.data?.pages[0]?.totalCount ?? 0;

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
  };

  return { query, items, totalCount, loadMore };
}
