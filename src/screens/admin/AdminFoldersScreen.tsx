import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { foldersApi } from '../../api';
import { AppText, Button, Card, ErrorNote, Input, StatusBadge } from '../../components/ui';
import { FolderLibrary } from '../../components/folders/FolderLibrary';
import { FormScreen } from '../../components/FormScreen';
import { Notice } from '../../components/Notice';
import { Poster } from '../../components/Poster';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { mimeFor } from '../../lib/files';
import { formatPhone, formatPrice } from '../../lib/format';
import { pickPoster } from '../../lib/pickImages';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { AdminFolder, TraceResult } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

/** Admin: müəllim qovluqları — satış məlumatı, poster, üzvlər, sənədlər. */
export function AdminFoldersScreen({ navigation }: RootStackScreenProps<'AdminFolders'>) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin', 'folders'], queryFn: foldersApi.all });
  const [libraryOf, setLibraryOf] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const folders = query.data ?? [];

  async function run(id: string, action: () => Promise<unknown>, done: string) {
    setBusyId(id);
    try {
      await action();
      toast(done, 'success');
      client.invalidateQueries({ queryKey: ['admin', 'folders'] });
      client.invalidateQueries({ queryKey: queryKeys.folders });
    } catch (err) {
      toast(apiErrorMessage(err, 'Alınmadı. Yenidən cəhd edin.'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function changePoster(folder: AdminFolder) {
    const file = await pickPoster();
    if (file) run(folder.id, () => foldersApi.uploadPoster(folder.id, file), 'Poster yükləndi.');
  }

  return (
    <FormScreen>
      <Button icon="plus" onPress={() => navigation.navigate('AdminFolderForm')}>
        Yeni qovluq
      </Button>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        isEmpty={folders.length === 0}
        emptyTitle="Hələ qovluq yoxdur"
        errorFallback="Qovluqlar yüklənmədi."
      >
        {folders.map(folder => (
          <Card key={folder.id} style={styles.card}>
            <StatusBadge tone={folder.isPublished ? 'free' : 'neutral'}>
              {folder.isPublished ? 'Saytdadır' : 'Gizlidir'}
            </StatusBadge>
            <AppText variant="h3">{folder.name}</AppText>
            <AppText variant="small" tone="muted">
              {folder.subject} · {formatPrice(folder.price)} / {folder.durationDays} gün · {folder.activeMembers} aktiv üzv
              · {folder.inCarts} nəfərin səbətində
            </AppText>
            {folder.posterUrl ? (
              <View style={styles.poster}>
                <Poster path={folder.posterUrl} name={folder.name} />
              </View>
            ) : null}
            <View style={styles.row}>
              <Button size="sm" onPress={() => navigation.navigate('AdminFolderMembers', { id: folder.id })}>
                Üzvlər
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => setLibraryOf(current => (current === folder.id ? null : folder.id))}
              >
                Sənədlər
              </Button>
              <Button size="sm" variant="secondary" onPress={() => navigation.navigate('AdminFolderForm', { id: folder.id })}>
                Düzəlt
              </Button>
              <Button size="sm" variant="secondary" loading={busyId === folder.id} onPress={() => changePoster(folder)}>
                {folder.posterUrl ? 'Posteri dəyiş' : 'Poster yüklə'}
              </Button>
              {folder.posterUrl ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyId === folder.id}
                  onPress={async () => {
                    if (await confirm('Poster silinsin?', folder.name, 'Sil')) {
                      run(folder.id, () => foldersApi.removePoster(folder.id), 'Poster silindi.');
                    }
                  }}
                >
                  Posteri sil
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="danger"
                disabled={busyId === folder.id}
                onPress={async () => {
                  if (await confirm('Qovluq silinsin?', folder.name, 'Sil')) {
                    run(folder.id, () => foldersApi.remove(folder.id), 'Qovluq silindi.');
                  }
                }}
              >
                Sil
              </Button>
            </View>
            {libraryOf === folder.id ? <FolderLibrary folderId={folder.id} /> : null}
          </Card>
        ))}
      </QueryState>
      <TracePanel />
    </FormScreen>
  );
}

/** «Bu sənəd kimindir?» — yayılmış fayl, mətn parçası və ya MM-XXXX-XXXX kodu ilə sahibini tapır. */
function TracePanel() {
  const status = useQuery({ queryKey: ['admin', 'library-status'], queryFn: foldersApi.libraryStatus });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TraceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setResult(null), [text]);

  async function run(action: () => Promise<TraceResult>) {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await action());
    } catch (err) {
      setError(apiErrorMessage(err, 'Yoxlanılmadı.'));
    } finally {
      setBusy(false);
    }
  }

  async function fromFile() {
    try {
      const [file] = await pick({ type: [types.pdf, types.docx, types.xlsx, types.pptx, types.plainText] });
      const name = file.name ?? 'sened.pdf';
      run(() => foldersApi.trace({ uri: file.uri, name, type: file.nativeType ?? mimeFor(name) }));
    } catch (err) {
      if (!isErrorWithCode(err) || err.code !== errorCodes.OPERATION_CANCELED) setError('Fayl seçilmədi.');
    }
  }

  const details = result?.found
    ? [
        result.email && `E-poçt: ${result.email}`,
        result.phone && `Telefon: ${formatPhone(result.phone)}`,
        result.folders.length > 0 && `Qovluqları: ${result.folders.join(', ')}`,
        result.code && `Kod: ${result.code} · tapıldığı yer: ${result.where}`,
      ].filter(Boolean)
    : [];

  return (
    <Card style={styles.card}>
      <AppText variant="h3">«Bu sənəd kimindir?»</AppText>
      <AppText variant="small" tone="muted" selectable>
        {status.data?.configured
          ? `Drive bağlıdır. Sənədlərin görünməsi üçün Drive qovluğunu bu ünvanla «Baxan» kimi paylaşın: ${status.data.serviceAccountEmail}`
          : 'Drive hələ sayta bağlanmayıb — sənədlər bölməsi müəllimlərə görünmür. Yoxlama yenə işləyir.'}
      </AppText>
      <Button icon="paperclip" loading={busy} onPress={fromFile}>
        Yayılmış faylı yüklə
      </Button>
      <Input
        label="Və ya kod / mətn parçası"
        multiline
        value={text}
        onChangeText={setText}
        placeholder="MM-XXXX-XXXX və ya Word sənədindən kopyalanmış mətn"
      />
      <Button size="sm" variant="secondary" disabled={busy || !text.trim()} onPress={() => run(() => foldersApi.traceText(text))}>
        Mətnə görə yoxla
      </Button>
      <ErrorNote message={error} />
      {result ? (
        <Notice tone={result.found ? 'info' : 'neutral'} title={result.message} text={details.join('\n')} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  poster: { width: 140 },
});
