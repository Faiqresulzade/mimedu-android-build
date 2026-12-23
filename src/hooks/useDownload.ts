import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, fileUrl, resourcesApi } from '../api';
import { downloadFile, openFile } from '../lib/files';
import { queryKeys } from '../lib/queryKeys';
import { toast } from '../lib/toast';
import { useLoginRedirect } from './useLoginRedirect';

/**
 * Sayğacı artırır və resursu açır.
 * Fayl resursu → endirilir (Android: Downloads/MIMEDU) və sistem viewer-ində açılır;
 * video/xarici link → brauzerdə/tətbiqdə açılır.
 */
export function useDownload(onForbidden?: (resourceId: string) => void) {
  const client = useQueryClient();
  const requireLogin = useLoginRedirect();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const download = useCallback(
    async (resourceId: string) => {
      setPendingId(resourceId);
      try {
        const result = await resourcesApi.download(resourceId);

        if (result.isExternal) {
          // Xarici link olduğu kimi açılır — API origin əlavə edilmir.
          await Linking.openURL(result.downloadUrl);
        } else {
          toast('Endirmə başladı…');
          const file = await downloadFile(fileUrl(result.downloadUrl), result.fileName);
          toast(
            file.savedToDownloads ? 'Fayl Downloads/MIMEDU qovluğuna yazıldı.' : 'Fayl endirildi.',
            'success',
          );
          await openFile(file);
        }

        client.invalidateQueries({ queryKey: queryKeys.resourcesAll });
        return result;
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) {
          if (onForbidden) onForbidden(resourceId);
          else toast('Bu resursu endirmək üçün əvvəlcə satın alın.');
        } else if (error instanceof ApiError && error.status === 401) {
          requireLogin();
        } else {
          toast(error instanceof Error && error.message ? error.message : 'Endirmə alınmadı.', 'error');
        }
        return null;
      } finally {
        setPendingId(null);
      }
    },
    [client, onForbidden, requireLogin],
  );

  return { download, pendingId };
}
