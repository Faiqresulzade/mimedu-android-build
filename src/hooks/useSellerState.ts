import { useQuery } from '@tanstack/react-query';
import { verificationApi } from '../api';
import { queryKeys } from '../lib/queryKeys';
import { useAuth } from './useAuth';

export type SellerState = 'loading' | 'none' | 'Pending' | 'Approved' | 'Rejected';

/** Ödənişli material sata bilirmi. Admin üçün təsdiq lazım deyil; yoxlama alınmasa server qərar verir. */
export function useSellerState(): SellerState {
  const { isAdmin, canPublishResources } = useAuth();
  const query = useQuery({
    queryKey: queryKeys.verification,
    queryFn: verificationApi.mine,
    enabled: canPublishResources && !isAdmin,
  });
  if (isAdmin || query.isError) return 'Approved';
  if (query.isPending) return 'loading';
  return query.data?.status ?? 'none';
}
