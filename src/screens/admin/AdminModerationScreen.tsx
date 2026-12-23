import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, fileUrl, notificationsApi } from '../../api';
import { useAuth } from '../../hooks/useAuth';
import { downloadFile, openFile } from '../../lib/files';
import { openUrl } from '../../lib/openLink';
import { AppText, Button, Card, Chip, EmptyState, Input, PriceBadge, StatusBadge } from '../../components/ui';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { apiErrorMessage } from '../../hooks/useApiError';
import { formatDateTime, resourceTypeLabel } from '../../lib/format';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { SellerStatus } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

type Kind = 'resources' | 'exams';

interface QueueItem {
  id: string;
  name: string;
  meta: string;
  isPaid: boolean;
  price: number;
  createdAt: string;
  link: string | null;
  fileName: string | null;
  description: string | null;
  authorId: string;
  /** Ödənişlidir, amma müəllim diplom yoxlamasından keçməyib — server də təsdiqə qoymur. */
  unverified: boolean;
}

const MISSING_REASON =
  'Texniki səbəbdən faylınız serverdə itib. Zəhmət olmasa, materialı yenidən yükləyin — tezliklə baxacağıq.';

/** Resurs və sınaq moderasiyası — təsdiq və ya səbəblə rədd. */
export function AdminModerationScreen({ navigation }: RootStackScreenProps<'AdminModeration'>) {
  const client = useQueryClient();
  const { user } = useAuth();
  const [kind, setKind] = useState<Kind>('resources');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const resources = useQuery({ queryKey: ['admin', 'pending', 'resources'], queryFn: adminApi.pendingResources });
  const exams = useQuery({ queryKey: ['admin', 'pending', 'exams'], queryFn: adminApi.pendingExams });
  const sellers = useQuery({ queryKey: ['admin', 'sellers'], queryFn: notificationsApi.sellerStatuses });
  // Növbədəki hər faylın serverdə olub-olmadığı (bir-bir — server yüklənməsin).
  const missing = useQuery({
    queryKey: ['admin', 'pending', 'missing', resources.dataUpdatedAt],
    enabled: Boolean(resources.data?.length),
    queryFn: async () => {
      const ids: string[] = [];
      for (const item of resources.data ?? []) {
        if (item.externalUrl || !item.originalFileName) continue;
        const info = await adminApi.resourceFileInfo(item.id).catch(() => null);
        if (info && !info.exists) ids.push(item.id);
      }
      return ids;
    },
  });
  const active = kind === 'resources' ? resources : exams;

  const items: QueueItem[] =
    kind === 'resources'
      ? (resources.data ?? []).map(item => ({
          id: item.id,
          name: item.name,
          meta: `${item.authorName} · ${item.subject} · ${item.grade}-ci sinif · ${resourceTypeLabel(item.type)}${
            item.originalFileName ? ` · ${item.originalFileName}` : ''
          }`,
          isPaid: item.isPaid,
          price: item.price,
          createdAt: item.createdAt,
          link: item.externalUrl,
          fileName: item.originalFileName,
          description: null,
          authorId: item.authorId,
          unverified: item.isPaid && item.authorVerified === false && item.authorId !== user?.id,
        }))
      : (exams.data ?? []).map(item => ({
          id: item.id,
          name: item.name,
          meta: `${item.authorName} · ${item.subject} · ${item.questionCount} sual · ${item.durationMinutes} dəq`,
          isPaid: item.isPaid,
          price: item.price,
          createdAt: item.createdAt,
          link: null,
          fileName: null,
          description: item.description,
          authorId: item.authorId,
          unverified: item.isPaid && item.authorVerified === false && item.authorId !== user?.id,
        }));

  function afterAction(id: string) {
    const key = ['admin', 'pending', kind];
    client.setQueryData<{ id: string }[]>(key, current => current?.filter(item => item.id !== id));
    client.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    client.invalidateQueries({ queryKey: kind === 'resources' ? ['resources'] : ['exams'] });
  }

  /** Moderator təsdiqdən əvvəl faylın özünü görməlidir. */
  async function openResource(item: QueueItem) {
    setBusyId(item.id);
    try {
      const info = await adminApi.resourceFileInfo(item.id);
      if (!info.exists || !info.url) {
        toast('Bu materialın faylı serverdə yoxdur.', 'error');
        return;
      }
      toast('Fayl açılır…');
      await openFile(await downloadFile(fileUrl(encodeURI(info.url)), info.fileName ?? item.fileName ?? 'material'));
    } catch (err) {
      toast(apiErrorMessage(err, 'Fayl açılmadı.'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function requestDocument(item: QueueItem) {
    setBusyId(item.id);
    try {
      await notificationsApi.requestVerification(item.authorId);
      await sellers.refetch();
      toast('Sorğu müəllimə göndərildi.', 'success');
    } catch (err) {
      toast(apiErrorMessage(err, 'Sorğu göndərilmədi.'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function approve(id: string) {
    setBusyId(id);
    try {
      if (kind === 'resources') await adminApi.approveResource(id);
      else await adminApi.approveExam(id);
      afterAction(id);
      toast(kind === 'resources' ? 'Təsdiqləndi və Resurs Bankına düşdü.' : 'Sınaq təsdiqləndi.', 'success');
    } catch (err) {
      toast(apiErrorMessage(err, 'Təsdiq alınmadı.'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function reject(id: string) {
    setBusyId(id);
    try {
      if (kind === 'resources') await adminApi.rejectResource(id, reason.trim() || undefined);
      else await adminApi.rejectExam(id, reason.trim() || undefined);
      afterAction(id);
      setRejectingId(null);
      setReason('');
      toast('Rədd edildi.');
    } catch (err) {
      toast(apiErrorMessage(err, 'Əməliyyat alınmadı.'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ScreenScroll onRefresh={() => Promise.all([resources.refetch(), exams.refetch()])}>
      <View style={styles.row}>
        <Chip active={kind === 'resources'} onPress={() => setKind('resources')}>
          {`Resurslar${resources.data ? ` (${resources.data.length})` : ''}`}
        </Chip>
        <Chip active={kind === 'exams'} onPress={() => setKind('exams')}>
          {`Sınaqlar${exams.data ? ` (${exams.data.length})` : ''}`}
        </Chip>
      </View>

      <QueryState isLoading={active.isLoading} error={active.error} onRetry={active.refetch} errorFallback="Növbə yüklənmədi.">
        {items.length === 0 ? (
          <EmptyState title="Moderasiya növbəsi boşdur" text="Yeni material yükləndikdə burada görünəcək." icon="check-all" />
        ) : null}
        {items.map(item => (
          <Card key={item.id} style={styles.card}>
            <View style={styles.row}>
              <StatusBadge tone="info">Moderasiyada</StatusBadge>
              <PriceBadge isPaid={item.isPaid} price={item.price} />
            </View>
            <AppText
              variant="h3"
              accessibilityRole="link"
              onPress={() =>
                kind === 'resources'
                  ? navigation.navigate('ResourceDetail', { id: item.id })
                  : navigation.navigate('ExamQuestions', { id: item.id })
              }
            >
              {item.name}
            </AppText>
            <AppText variant="small" tone="muted">
              {item.meta}
            </AppText>
            <AppText variant="caption" tone="faint">
              {formatDateTime(item.createdAt)}
            </AppText>
            {kind === 'exams' ? (
              <Button
                variant="secondary"
                size="sm"
                icon="clipboard-text-outline"
                onPress={() => navigation.navigate('ExamQuestions', { id: item.id })}
              >
                Suallara bax
              </Button>
            ) : null}
            {item.link ? (
              <Button variant="ghost" size="sm" icon="open-in-new" onPress={() => openUrl(item.link!)}>
                Linki yoxla
              </Button>
            ) : null}

            {item.description ? <AppText variant="small">{item.description}</AppText> : null}
            {item.fileName && missing.data?.includes(item.id) ? (
              <>
                <Notice
                  tone="danger"
                  title="Bu materialın faylı serverdə yoxdur"
                  text={`Fayl (${item.fileName}) köhnə serverdə itib. Rədd edin ki, müəllif yenidən yükləsin — təsdiqləməyin.`}
                />
                <Button
                  variant="danger"
                  size="sm"
                  disabled={busyId === item.id}
                  onPress={() => {
                    setRejectingId(item.id);
                    setReason(MISSING_REASON);
                  }}
                >
                  Yenidən yükləməsini istə
                </Button>
              </>
            ) : item.fileName ? (
              <Button
                variant="secondary"
                size="sm"
                icon="file-eye-outline"
                loading={busyId === item.id}
                onPress={() => openResource(item)}
              >
                Faylı aç
              </Button>
            ) : null}
            {item.unverified ? (
              <SellerCheck
                status={sellers.data?.find(status => status.userId === item.authorId)}
                busy={busyId === item.id}
                onRequest={() => requestDocument(item)}
                onOpen={() => navigation.navigate('AdminVerifications')}
              />
            ) : null}

            {rejectingId === item.id ? (
              <View style={styles.reject}>
                <Input
                  label="Rədd səbəbi (istəyə bağlı)"
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Məs. fayl açılmır, mövzu uyğun deyil"
                  multiline
                />
                <View style={styles.row}>
                  <Button variant="danger" size="sm" loading={busyId === item.id} onPress={() => reject(item.id)}>
                    Rədd et
                  </Button>
                  <Button variant="ghost" size="sm" onPress={() => setRejectingId(null)}>
                    Ləğv et
                  </Button>
                </View>
              </View>
            ) : (
              <View style={styles.row}>
                <Button
                  size="sm"
                  icon="check"
                  loading={busyId === item.id}
                  disabled={item.unverified}
                  onPress={() => approve(item.id)}
                >
                  Təsdiqlə
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon="close"
                  disabled={busyId === item.id}
                  onPress={() => {
                    setRejectingId(item.id);
                    setReason('');
                  }}
                >
                  Rədd et
                </Button>
              </View>
            )}
          </Card>
        ))}
      </QueryState>
    </ScreenScroll>
  );
}

/** Ödənişli material təsdiqsiz müəllimindirsə: niyə təsdiqlənmir və sənəd istəmək düyməsi. */
function SellerCheck({
  status,
  busy,
  onRequest,
  onOpen,
}: {
  status?: SellerStatus;
  busy: boolean;
  onRequest: () => void;
  onOpen: () => void;
}) {
  if (status?.verification === 'Pending') {
    return (
      <>
        <Notice text="Müəllim sənədini göndərib, baxmağınızı gözləyir." />
        <Button size="sm" variant="secondary" onPress={onOpen}>
          Sənədə bax
        </Button>
      </>
    );
  }
  const seen = status?.seenAt ? `müəllim görüb (${formatDateTime(status.seenAt)})` : 'müəllim hələ görməyib';
  return (
    <>
      <Notice
        title="Müəllim hələ təsdiqdən keçməyib"
        text={`Ödənişli material yalnız diplom yoxlanandan sonra təsdiqlənir.${
          status?.requestedAt ? `\nSorğu göndərilib: ${formatDateTime(status.requestedAt)} · ${seen}` : ''
        }`}
      />
      <Button size="sm" variant="secondary" loading={busy} onPress={onRequest}>
        {status?.requestedAt ? 'Yenidən xatırlat' : 'Sənəd istə'}
      </Button>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  card: { gap: spacing.sm },
  reject: { gap: spacing.md },
});
