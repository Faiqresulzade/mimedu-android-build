import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { payoutsApi, resourcesApi } from '../../api';
import { DeleteResourceButton } from '../../components/DeleteResourceButton';
import { AppText, Button, Card, EmptyState, PriceBadge, StatCard, StatusBadge } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { apiErrorMessage } from '../../hooks/useApiError';
import { toast } from '../../lib/toast';
import { formatNumber, formatPrice, resourceTypeLabel } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { layout, fonts, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Resource } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function TeacherResourcesScreen({ navigation }: RootStackScreenProps<'TeacherResources'>) {
  const { app } = useAppTheme();
  const client = useQueryClient();
  const [savingId, setSavingId] = useState<string | null>(null);
  const query = useQuery({ queryKey: queryKeys.myResources, queryFn: resourcesApi.mine });
  // Qazanc yalnız ödənilmiş satışlardandır — endirmə sayı satış deyil.
  const earnings = useQuery({ queryKey: queryKeys.earnings, queryFn: payoutsApi.mine });
  const resources = query.data ?? [];
  const netOf = (id: string) =>
    earnings.data?.items.find(item => item.itemType === 'Resource' && item.itemId === id)?.net ?? 0;

  const pending = resources.filter(item => item.status === 'Pending');
  const rejected = resources.filter(item => item.status === 'Rejected');
  const approved = resources.filter(item => item.status === 'Approved');
  const totalDownloads = resources.reduce((sum, item) => sum + item.downloads, 0);

  async function toggleStudents(item: Resource) {
    const visible = !item.visibleToStudents;
    setSavingId(item.id);
    try {
      await resourcesApi.setStudentVisibility(item.id, visible);
      client.setQueryData<Resource[]>(queryKeys.myResources, current =>
        current?.map(r => (r.id === item.id ? { ...r, visibleToStudents: visible } : r)),
      );
      toast(visible ? 'Şagirdlərə açıldı.' : 'Şagirdlərə bağlandı.', 'success');
    } catch (err) {
      toast(apiErrorMessage(err, 'Dəyişdirilmədi.'), 'error');
    } finally {
      setSavingId(null);
    }
  }

  const list = (items: Resource[], render: (item: Resource) => React.ReactNode) => (
    <Card padded={false}>
      {items.map((item, index) => (
        <View key={item.id} style={[styles.row, index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]]}>
          {render(item)}
          {item.isLinkBased && !item.isPaid && item.status !== 'Rejected' ? (
            <Button size="sm" variant="secondary" loading={savingId === item.id} onPress={() => toggleStudents(item)}>
              {item.visibleToStudents ? 'Şagirdlərə bağla' : 'Şagirdlərə aç'}
            </Button>
          ) : null}
          <DeleteResourceButton resourceId={item.id} resourceName={item.name} />
        </View>
      ))}
    </Card>
  );

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch} errorFallback="Resurslar yüklənmədi.">
        <View style={styles.stats}>
          <StatCard label="Resurs sayı" value={formatNumber(resources.length)} />
          <StatCard label="Moderasiyada" value={formatNumber(pending.length)} />
        </View>
        <StatCard label="Ümumi endirmə" value={formatNumber(totalDownloads)} />

        <Button icon="upload" onPress={() => navigation.navigate('TeacherUpload')}>
          Yeni material yüklə
        </Button>

        {pending.length > 0 ? (
          <View style={styles.section}>
            <AppText variant="h3">Moderasiyada olanlar</AppText>
            {list(pending, item => (
              <>
                <View style={styles.flex}>
                  <AppText variant="label" tone="heading">
                    {item.name}
                  </AppText>
                  <AppText variant="small" tone="muted">
                    {item.subject} · {item.grade}-ci sinif · {resourceTypeLabel(item.type)}
                  </AppText>
                </View>
                <StatusBadge tone="info">Moderasiyada</StatusBadge>
              </>
            ))}
          </View>
        ) : null}

        {rejected.length > 0 ? (
          <View style={styles.section}>
            <AppText variant="h3">Rədd edilənlər</AppText>
            {list(rejected, item => (
              <>
                <View style={styles.flex}>
                  <AppText
                    variant="label"
                    tone="heading"
                    accessibilityRole="link"
                    onPress={() => navigation.navigate('ResourceDetail', { id: item.id })}
                  >
                    {item.name}
                  </AppText>
                  <AppText variant="small" tone="muted">
                    {item.subject} · {item.grade}-ci sinif · səbəbə baxmaq üçün toxunun
                  </AppText>
                </View>
                <StatusBadge tone="danger">Rədd edilib</StatusBadge>
              </>
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          <AppText variant="h3">Təsdiqlənmiş resurslarım</AppText>
          {approved.length === 0 ? (
            <EmptyState title="Hələ təsdiqlənmiş resursunuz yoxdur" text="«Yüklə» bölməsindən ilk materialınızı göndərin." />
          ) : (
            list(approved, item => {
              const earning = item.isPaid ? netOf(item.id) : null;
              return (
                <>
                  <View style={styles.flex}>
                    <AppText
                      variant="label"
                      tone="heading"
                      accessibilityRole="link"
                      onPress={() => navigation.navigate('ResourceDetail', { id: item.id })}
                    >
                      {item.name}
                    </AppText>
                    <AppText variant="small" tone="muted">
                      {item.subject} · {formatNumber(item.downloads)} endirmə
                    </AppText>
                    <PriceBadge isPaid={item.isPaid} price={item.price} />
                  </View>
                  <AppText style={styles.earning}>{earning === null ? '—' : formatPrice(earning)}</AppText>
                </>
              );
            })
          )}
        </View>
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: spacing.md },
  section: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  flex: { flexGrow: 1, flexBasis: 180, gap: 4 },
  earning: { fontFamily: fonts.bold, minWidth: 70, textAlign: 'right' },
});
