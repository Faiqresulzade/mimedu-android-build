import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { trainingsApi } from '../../api';
import { AppText, Button, Card, FormatBadge, ProgressBar, StatusBadge } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { useAddToCart } from '../../hooks/useAddToCart';
import { formatPrice } from '../../lib/format';
import { canGetInApp } from '../../lib/payment';
import { queryKeys } from '../../lib/queryKeys';
import { fonts, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { RootStackScreenProps } from '../../navigation/types';

/** Yazıldığınız təlimlərin gedişatı və hələ yazılmadıqlarınız (veb "Təlimlərim"). */
export function MyTrainingsScreen({ navigation }: RootStackScreenProps<'MyTrainings'>) {
  const { app } = useAppTheme();
  const all = useQuery({ queryKey: queryKeys.trainings, queryFn: trainingsApi.list });
  const mine = useQuery({ queryKey: queryKeys.myTrainings, queryFn: trainingsApi.mine });
  const { add, pendingId } = useAddToCart();

  const refetch = () => Promise.all([all.refetch(), mine.refetch()]);
  const trainings = all.data ?? [];
  const enrollments = mine.data ?? [];

  // Yazıldıqlarım əvvəldə.
  const sorted = trainings
    .slice()
    .sort(
      (a, b) =>
        Number(enrollments.some(e => e.trainingId === b.id)) - Number(enrollments.some(e => e.trainingId === a.id)),
    );

  return (
    <ScreenScroll onRefresh={refetch}>
      <AppText variant="small" tone="muted">
        Yazıldığınız təlimlərin gedişatı və hələ yazılmadıqlarınız.
      </AppText>
      <QueryState
        isLoading={all.isLoading || mine.isLoading}
        error={all.error ?? mine.error}
        onRetry={refetch}
        isEmpty={trainings.length === 0}
        emptyTitle="Hazırda aktiv təlim yoxdur"
        errorFallback="Təlimlər yüklənmədi."
      >
        {sorted.map(training => {
          const enrollment = enrollments.find(item => item.trainingId === training.id);
          return (
            <Card
              key={training.id}
              style={styles.card}
              onPress={() => navigation.navigate('TrainingDetail', { id: training.id })}
              accessibilityLabel={training.name}
            >
              <View style={styles.head}>
                <FormatBadge format={training.format} />
                <StatusBadge tone={!enrollment ? 'neutral' : enrollment.status === 'Completed' ? 'free' : 'info'}>
                  {!enrollment ? 'Yazılmamış' : enrollment.status === 'Completed' ? 'Tamamlandı' : 'Davam edir'}
                </StatusBadge>
              </View>
              <AppText variant="h3">{training.name}</AppText>
              <AppText variant="small" tone="muted">
                {training.metaLabel}
              </AppText>

              {enrollment ? (
                <View style={styles.progress}>
                  <View style={styles.head}>
                    <AppText variant="small" tone="muted">
                      {enrollment.completedLessonCount} / {enrollment.totalLessonCount} dərs
                    </AppText>
                    <AppText variant="small" tone="heading" style={styles.bold}>
                      {enrollment.progressPercent}%
                    </AppText>
                  </View>
                  <ProgressBar value={enrollment.progressPercent} />
                  <View style={styles.actions}>
                    <Button
                      size="sm"
                      variant={enrollment.status === 'Completed' ? 'secondary' : 'primary'}
                      onPress={() => navigation.navigate('TrainingLessons', { id: training.id })}
                    >
                      {enrollment.status === 'Completed' ? 'Dərsləri təkrar bax' : 'Davam et'}
                    </Button>
                    {enrollment.status === 'Completed' ? (
                      <Button size="sm" onPress={() => navigation.navigate('MyCertificates')}>
                        Sertifikatı gör
                      </Button>
                    ) : null}
                  </View>
                </View>
              ) : (
                <View style={[styles.footer, { borderTopColor: app.borderLight }]}>
                  <AppText variant="small" style={[styles.flex, { color: app.textSecondary }]}>
                    Qeydiyyat açıqdır · {formatPrice(training.price)}
                  </AppText>
                  {canGetInApp(training.price) ? (
                    <Button size="sm" loading={pendingId === training.id} onPress={() => add('Training', training.id)}>
                      Səbətə əlavə et
                    </Button>
                  ) : null}
                </View>
              )}
            </Card>
          );
        })}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  progress: { gap: spacing.sm, marginTop: spacing.sm },
  bold: { fontFamily: fonts.semibold },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderTopWidth: 1, paddingTop: spacing.md, marginTop: spacing.xs },
  flex: { flex: 1 },
});
