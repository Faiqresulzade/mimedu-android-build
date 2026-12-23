import { useQuery } from '@tanstack/react-query';
import { resourcesApi } from '../api';
import { subjectOptions } from '../lib/filters';

/** Filtrdə yalnız materialı olan fənlər göstərilir; siyahı hələ gəlməyibsə hamısı. */
export function useAvailableSubjects() {
  const { data } = useQuery({
    queryKey: ['resources', 'subjects'],
    queryFn: async () => [...new Set((await resourcesApi.list({ pageSize: 100 })).items.map(item => item.subject))],
    staleTime: 10 * 60_000,
  });
  if (!data?.length) return subjectOptions;
  const known = subjectOptions.filter(option => option.value === null || data.includes(option.value));
  const extra = data.filter(subject => !subjectOptions.some(option => option.value === subject));
  return [...known, ...extra.sort((a, b) => a.localeCompare(b, 'az')).map(subject => ({ value: subject, label: subject }))];
}
