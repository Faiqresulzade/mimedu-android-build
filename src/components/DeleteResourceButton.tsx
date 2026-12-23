import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { resourcesApi } from '../api';
import { Button } from './ui';
import { apiErrorMessage } from '../hooks/useApiError';
import { queryKeys } from '../lib/queryKeys';
import { toast } from '../lib/toast';

interface Props {
  resourceId: string;
  resourceName: string;
  onDeleted?: () => void;
  fullWidth?: boolean;
}

/** Resursu silmə düyməsi (müəllif və admin) — əvvəlcə təsdiq soruşur. */
export function DeleteResourceButton({ resourceId, resourceName, onDeleted, fullWidth }: Props) {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await resourcesApi.remove(resourceId);
      toast('Resurs silindi.', 'success');
      onDeleted?.();
      client.invalidateQueries({ queryKey: queryKeys.resourcesAll });
    } catch (err) {
      toast(apiErrorMessage(err, 'Resurs silinmədi.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      size="sm"
      variant="danger"
      icon="trash-can-outline"
      fullWidth={fullWidth}
      loading={busy}
      onPress={() =>
        Alert.alert(
          `«${resourceName}» silinsin?`,
          'Resurs Bankından çıxacaq və geri qaytarılmır. Əvvəl alanlar materialı açmağa davam edəcək.',
          [
            { text: 'İmtina', style: 'cancel' },
            { text: 'Bəli, sil', style: 'destructive', onPress: remove },
          ],
        )
      }
    >
      Sil
    </Button>
  );
}
