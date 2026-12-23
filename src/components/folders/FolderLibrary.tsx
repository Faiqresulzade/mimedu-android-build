import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { foldersApi } from '../../api';
import { AppText, Button, Card, ErrorNote, Spinner } from '../ui';
import { apiErrorMessage } from '../../hooks/useApiError';
import { downloadProtected, openFile } from '../../lib/files';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { layout, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { FolderLibraryItem } from '../../types';

const formatLabels: Record<string, string> = { pdf: 'PDF', docx: 'Word', xlsx: 'Excel', pptx: 'PowerPoint' };

function formatSize(size: number | null) {
  if (!size) return null;
  return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Qovluğun sənədləri: Drive-dakı qovluqlar eyni sıra ilə görünür. Hər endirilən nüsxədə
 * müəllimin gizli izi olur — orijinal fayl verilmir.
 */
export function FolderLibrary({ folderId }: { folderId: string }) {
  const { app } = useAppTheme();
  const [parent, setParent] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const query = useQuery({
    queryKey: queryKeys.folderLibrary(folderId, parent),
    queryFn: () => foldersApi.library(folderId, parent),
  });
  const library = query.data;

  async function download(item: FolderLibraryItem, format: string) {
    setBusy(`${item.id}:${format}`);
    try {
      const name = `${item.name.replace(/\.[a-z0-9]{2,5}$/i, '')}.${format}`;
      const file = await downloadProtected(foldersApi.downloadPath(folderId, item.id, format), name);
      toast(file.savedToDownloads ? 'Fayl Downloads/MIMEDU qovluğuna yazıldı.' : 'Fayl endirildi.', 'success');
      await openFile(file);
    } catch (err) {
      toast(err instanceof Error && err.message ? err.message : 'Fayl endirilmədi.', 'error');
    } finally {
      setBusy(null);
    }
  }

  // Qovluq hələ sayta qoşulmayıbsa bölmə heç görünmür.
  if (library && !library.available && library.message?.includes('qoşulmayıb')) return null;

  return (
    <Card style={styles.card}>
      <AppText variant="h3">Sənədlər</AppText>
      <AppText variant="small" tone="muted">
        Hər fayl sizin adınıza hazırlanır və içində sizə aid görünməz nişan olur. Sənədləri başqalarına göndərməyin.
      </AppText>

      {library && library.path.length > 1 ? (
        <View style={styles.path}>
          {library.path.map((crumb, index) => {
            const last = index === library.path.length - 1;
            const label = index === 0 ? 'Əsas' : crumb.name;
            return (
              <React.Fragment key={crumb.id}>
                {index > 0 ? <Icon name="chevron-right" size={16} color={app.muted} /> : null}
                <AppText
                  variant="label"
                  tone={last ? 'heading' : 'primary'}
                  accessibilityRole={last ? undefined : 'link'}
                  onPress={last ? undefined : () => setParent(index === 0 ? undefined : crumb.id)}
                  style={styles.crumb}
                >
                  {label}
                </AppText>
              </React.Fragment>
            );
          })}
        </View>
      ) : null}

      {query.error ? <ErrorNote message={apiErrorMessage(query.error, 'Sənədlər yüklənmədi.')} /> : null}
      {query.isLoading ? <Spinner /> : null}
      {library && !library.available && library.message ? (
        <AppText variant="small" tone="muted">
          {library.message}
        </AppText>
      ) : null}
      {library?.available && library.items.length === 0 ? (
        <AppText variant="small" tone="muted">
          Bu qovluq hələ boşdur.
        </AppText>
      ) : null}
      {library?.available
        ? library.items.map((item, index) => {
            const divider = index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }];
            if (item.isFolder) {
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setParent(item.id)}
                  accessibilityRole="button"
                  style={[styles.row, divider]}
                >
                  <Icon name="folder-outline" size={22} color={app.primary} />
                  <AppText variant="label" tone="heading" style={styles.flex}>
                    {item.name}
                  </AppText>
                  <Icon name="chevron-right" size={20} color={app.muted} />
                </Pressable>
              );
            }
            return (
              <View key={item.id} style={[styles.file, divider]}>
                <AppText variant="small">{item.name}</AppText>
                {formatSize(item.size) ? (
                  <AppText variant="caption" tone="muted">
                    {formatSize(item.size)}
                  </AppText>
                ) : null}
                <View style={styles.formats}>
                  {item.formats.length === 0 ? (
                    <AppText variant="caption" tone="muted">
                      Saytdan verilmir
                    </AppText>
                  ) : null}
                  {item.formats.map(format => (
                    <Button
                      key={format}
                      size="sm"
                      variant="secondary"
                      icon="download"
                      disabled={busy !== null}
                      loading={busy === `${item.id}:${format}`}
                      onPress={() => download(item, format)}
                    >
                      {formatLabels[format] ?? format}
                    </Button>
                  ))}
                </View>
              </View>
            );
          })
        : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  path: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  crumb: { paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52, paddingTop: spacing.sm },
  file: { gap: spacing.sm, paddingTop: spacing.md },
  formats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flex: 1 },
});
