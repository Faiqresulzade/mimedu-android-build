import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { trainingsApi } from '../../api';
import { AppText, Button, Card } from '../../components/ui';
import { PhoneLink } from '../../components/PhoneLink';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { shareTextFile } from '../../lib/files';
import { formatDateTime, formatPhone } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { layout, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { TrainingEnrollment } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

/** Admin: təlimə yazılanlar, səbətində olanlar, Excel üçün CSV və səhv qeydiyyatı silmə. */
export function AdminEnrollmentsScreen({ route }: RootStackScreenProps<'AdminEnrollments'>) {
  const { id, name } = route.params;
  const { app } = useAppTheme();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['admin', 'enrollments', id],
    queryFn: () => trainingsApi.enrollments(id),
    staleTime: 0,
  });
  const interest = useQuery({ queryKey: ['admin', 'cart-interest', id], queryFn: () => trainingsApi.cartInterest(id) });
  const items = query.data ?? [];
  const interested = interest.data ?? [];
  const divider = (index: number) => index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }];

  async function remove(item: TrainingEnrollment) {
    const ok = await confirm(
      `${item.fullName || 'Adsız istifadəçi'} — qeydiyyat silinsin?`,
      'Bu istifadəçi təlimin dərslərinə girişi itirəcək. Yalnız sınaq və ya səhv qeydiyyatı silin — ödəniş edən iştirakçını silməyin.',
      'Sil',
    );
    if (!ok) return;
    try {
      await trainingsApi.removeEnrollment(id, item.enrollmentId);
      client.invalidateQueries({ queryKey: ['admin', 'enrollments', id] });
      client.invalidateQueries({ queryKey: queryKeys.trainings });
      toast('Qeydiyyat silindi.');
    } catch (err) {
      toast(apiErrorMessage(err, 'Qeydiyyat silinmədi.'), 'error');
    }
  }

  async function exportCsv() {
    const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const person = (p: { fullName: string; phone?: string | null; email: string | null }) => [
      p.fullName || '—',
      p.phone ? formatPhone(p.phone) : '',
      p.email ?? '',
    ];
    const rows = [
      ['№', 'Ad Soyad', 'Telefon', 'E-poçt', 'Tarix', 'Vəziyyət', 'İrəliləyiş %', 'Tamamlayıb'],
      ...items.map((item, i) => [
        String(i + 1),
        ...person(item),
        formatDateTime(item.enrolledAt),
        'Yazılıb',
        String(item.progressPercent),
        item.completed ? 'Bəli' : 'Xeyr',
      ]),
      ...interested.map((item, i) => [
        String(items.length + i + 1),
        ...person(item),
        formatDateTime(item.addedAt),
        'Səbətdə, ödəniş etməyib',
        '',
        '',
      ]),
    ];
    try {
      // Excel Azərbaycan hərflərini düzgün açsın deyə BOM və ";" ayırıcı.
      await shareTextFile(`\uFEFF${rows.map(row => row.map(quote).join(';')).join('\r\n')}`, 'telim-qeydiyyatlari.csv');
    } catch {
      toast('Fayl paylaşılmadı.', 'error');
    }
  }

  return (
    <ScreenScroll onRefresh={() => Promise.all([query.refetch(), interest.refetch()])}>
      <AppText variant="h3">{name}</AppText>
      {items.length + interested.length > 0 ? (
        <Button size="sm" variant="secondary" icon="share-variant" onPress={exportCsv}>
          Excel üçün paylaş
        </Button>
      ) : null}
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        isEmpty={items.length === 0}
        emptyTitle="Heç kim yazılmayıb"
        errorFallback="Qeydiyyatlar yüklənmədi."
      >
        <AppText variant="h3">Yazılanlar ({items.length})</AppText>
        <Card padded={false}>
          {items.map((item, index) => (
            <View key={item.enrollmentId} style={[styles.item, divider(index)]}>
              <AppText variant="label" tone="heading">
                {index + 1}. {item.fullName || 'Adsız istifadəçi'}
              </AppText>
              <PhoneLink phone={item.phone} />
              <AppText variant="caption" tone="muted" selectable>
                {item.email ?? 'e-poçt yoxdur'} · {formatDateTime(item.enrolledAt)} ·{' '}
                {item.completed ? 'tamamlayıb' : `${item.progressPercent}%`}
              </AppText>
              <Button size="sm" variant="ghost" onPress={() => remove(item)}>
                Qeydiyyatı sil
              </Button>
            </View>
          ))}
        </Card>
      </QueryState>
      {interested.length > 0 ? (
        <>
          <AppText variant="h3">Səbətində olanlar ({interested.length})</AppText>
          <AppText variant="small" tone="muted">
            Təlimi seçiblər, amma ödənişi hələ etməyiblər.
          </AppText>
          <Card padded={false}>
            {interested.map((item, index) => (
              <View key={item.userId} style={[styles.item, divider(index)]}>
                <AppText variant="label" tone="heading">
                  {index + 1}. {item.fullName || 'Adsız istifadəçi'}
                </AppText>
                <PhoneLink phone={item.phone} />
                <AppText variant="caption" tone="muted" selectable>
                  {item.email ?? 'e-poçt yoxdur'} · {formatDateTime(item.addedAt)}
                </AppText>
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({ item: { padding: spacing.lg, gap: spacing.xs } });
