import { useCallback, useContext, useState } from 'react';
import HapticFeedback from 'react-native-haptic-feedback';
import { ApiError } from '../api';
import { toast } from '../lib/toast';
import type { ItemType } from '../types';
import { PhonePromptContext } from '../context/PhonePromptContext';
import { useAuth } from './useAuth';
import { useCart } from './useCart';
import { useLoginRedirect } from './useLoginRedirect';

/**
 * "Səbətə əlavə et" davranışının tək mərkəzi:
 * login yoxlaması + backend biznes qaydalarının (400/409) toast-a çevrilməsi.
 */
export function useAddToCart() {
  const { isAuthenticated, user } = useAuth();
  const askPhone = useContext(PhonePromptContext);
  const hasPhone = Boolean(user?.phoneNumber);
  const { add: addMutation } = useCart();
  const requireLogin = useLoginRedirect();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const add = useCallback(
    async (itemType: ItemType, itemId: string) => {
      if (!isAuthenticated) {
        requireLogin();
        return;
      }

      // Təlim iştirakçısı və qovluq üzvü ilə əlaqə saxlanılmalıdır — nömrəsiz olmur.
      if ((itemType === 'Training' || itemType === 'Folder') && !hasPhone && !(await askPhone())) {
        toast('Davam etmək üçün əlaqə nömrəsi lazımdır.');
        return;
      }

      setPendingId(itemId);
      try {
        await addMutation.mutateAsync({ itemType, itemId });
        HapticFeedback.trigger('impactLight');
        toast('Səbətə əlavə edildi.', 'success');
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          toast(error.message || 'Bu məhsul artıq səbətdədir.');
        } else if (error instanceof ApiError) {
          toast(error.detail || 'Səbətə əlavə etmək alınmadı.', 'error');
        } else {
          toast('Səbətə əlavə etmək alınmadı.', 'error');
        }
      } finally {
        setPendingId(null);
      }
    },
    [isAuthenticated, hasPhone, askPhone, addMutation, requireLogin],
  );

  return { add, pendingId };
}
