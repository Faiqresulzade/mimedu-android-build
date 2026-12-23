import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ksqApi } from '../api';
import { queryKeys } from '../lib/queryKeys';
import type { AiFeatureKey } from '../types';

/** Bir sorğuya ən çox neçə şəkil (serverdəki AiLimits:MaxImagesPerRequest ilə eyni). */
export const AI_MAX_IMAGES = 3;

/** Test yoxlamanın AI limitləri — hər AI sorğusundan sonra `refresh` çağırılır. */
export function useKsqQuota() {
  const client = useQueryClient();
  const { data: quota } = useQuery({ queryKey: queryKeys.ksqQuota, queryFn: ksqApi.quota, staleTime: 0 });
  const refresh = useCallback(() => {
    client.invalidateQueries({ queryKey: queryKeys.ksqQuota });
  }, [client]);

  /** Limit məlumatı gəlməsə düymələr açıq qalır — server yenə də yoxlayır. */
  function canUse(feature: AiFeatureKey) {
    if (!quota) return true;
    if (quota.globalPaused) return false;
    if (quota.unlimited) return true;
    const item = quota.features.find(f => f.feature === feature);
    return !item || item.remaining > 0;
  }

  return { quota, refresh, canUse };
}
