import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { examsApi, resourcesApi } from '../../api';
import { AppText, Button, Card, EmptyState, PriceBadge, StatusBadge } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { accessLabel } from '../../components/catalog/ResourceCard';
import { useDownload } from '../../hooks/useDownload';
import { resourceTypeLabel } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { layout, spacing } from '../../theme';
import { useAuth } from '../../hooks/useAuth';
import { useAppTheme } from '../../theme/useAppTheme';
import type { RootStackScreenProps } from '../../navigation/types';

/** Ödənişi tamamlanmış resurslar və sınaqlar (veb "Aldıqlarım" tabı). */
export function PurchasedScreen({ navigation }: RootStackScreenProps<'Purchased'>) {
  const { isPupil } = useAuth();
  const { app } = useAppTheme();
  const resources = useQuery({ queryKey: queryKeys.purchasedResources, queryFn: resourcesApi.purchased });
  const exams = useQuery({ queryKey: queryKeys.purchasedExams, queryFn: examsApi.purchased });
  const { download, pendingId } = useDownload();

  const isLoading = resources.isLoading || exams.isLoading;
  const error = resources.error ?? exams.error;
  const refetch = () => Promise.all([resources.refetch(), exams.refetch()]);

  const resourceList = resources.data ?? [];
  const examList = exams.data ?? [];

  return (
    <ScreenScroll onRefresh={refetch}>
      <AppText variant="small" tone="muted">
        {isPupil
          ? 'Ödənişi tamamlanmış sınaqlar.'
          : 'Ödənişi tamamlanmış resurslar və sınaqlar. Təlimləriniz «Təlimlərim» bölməsindədir.'}
      </AppText>

      <QueryState isLoading={isLoading} error={error} onRetry={refetch} errorFallback="Siyahı yüklənmədi.">
        {resourceList.length === 0 && examList.length === 0 ? (
          <EmptyState
            title="Hələ heç nə almamısınız"
            text={
              isPupil
                ? 'Aldığınız sınaqlar burada görünəcək.'
                : 'Resurs Bankından və ya sınaq kataloqundan material aldıqda burada görünəcək.'
            }
            action={
              <Button size="sm" variant="secondary" onPress={() => navigation.navigate('Main', { screen: isPupil ? 'PupilExams' : 'Resources' })}>
                {isPupil ? 'Sınaqlara keç' : 'Resurs Bankına keç'}
              </Button>
            }
          />
        ) : null}

        {resourceList.length > 0 ? (
          <View style={styles.section}>
            <AppText variant="h3">Resurslar ({resourceList.length})</AppText>
            <Card padded={false}>
              {resourceList.map((item, index) => (
                <View key={item.id} style={[styles.row, index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]]}>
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
                      {item.subject} · {item.grade}-ci sinif · {resourceTypeLabel(item.type)}
                    </AppText>
                    <PriceBadge isPaid={item.isPaid} price={item.price} />
                  </View>
                  <Button size="sm" variant="secondary" loading={pendingId === item.id} onPress={() => download(item.id)}>
                    {item.isLinkBased && item.type !== 'Video' ? 'Aç' : accessLabel(item, true)}
                  </Button>
                </View>
              ))}
            </Card>
          </View>
        ) : null}

        {examList.length > 0 ? (
          <View style={styles.section}>
            <AppText variant="h3">Sınaqlar ({examList.length})</AppText>
            <Card padded={false}>
              {examList.map((item, index) => (
                <View key={item.id} style={[styles.row, index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]]}>
                  <View style={styles.flex}>
                    <AppText variant="label" tone="heading">
                      {item.name}
                    </AppText>
                    <AppText variant="small" tone="muted">
                      {item.subject} · {item.questionCount} sual · {item.durationMinutes} dəq
                    </AppText>
                    <StatusBadge tone="free">Alınıb</StatusBadge>
                  </View>
                  <Button size="sm" variant="secondary" onPress={() => navigation.navigate('ExamDetail', { id: item.id })}>
                    Sınağa keç
                  </Button>
                </View>
              ))}
            </Card>
          </View>
        ) : null}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  flex: { flex: 1, gap: 4 },
});
