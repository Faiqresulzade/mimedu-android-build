import React, { useLayoutEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { trainingsApi } from '../../api';
import { AppText, Button, Card, FormatBadge } from '../../components/ui';
import { Poster } from '../../components/Poster';
import { InfoRows } from '../../components/InfoRows';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { useAddToCart } from '../../hooks/useAddToCart';
import { Notice } from '../../components/Notice';
import { formatPrice } from '../../lib/format';
import { restoreLines } from '../../lib/multiline';
import { trainingCountdown, trainingDateLabel } from '../../lib/trainingDates';
import { trainingDuration } from '../../lib/trainingDuration';
import { PURCHASE_UNAVAILABLE_TEXT, canGetInApp } from '../../lib/payment';
import { queryKeys } from '../../lib/queryKeys';
import { fonts, palette, radius, spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

export function TrainingDetailScreen({ navigation, route }: RootStackScreenProps<'TrainingDetail'>) {
  const { id } = route.params;
  const query = useQuery({ queryKey: queryKeys.training(id), queryFn: () => trainingsApi.get(id) });
  const { add, pendingId } = useAddToCart();
  const training = query.data;

  useLayoutEffect(() => {
    if (training) navigation.setOptions({ title: training.name });
  }, [navigation, training]);

  if (!training) {
    return (
      <ScreenScroll>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="Təlim tapılmadı."
        />
      </ScreenScroll>
    );
  }

  const soldOut = training.seatsLeft !== null && training.seatsLeft <= 0;
  const dateLabel = trainingDateLabel(training);
  const countdown = trainingCountdown(training);
  const syllabus = training.syllabus.slice().sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <View style={styles.header}>
        {training.posterUrl ? <Poster path={training.posterUrl} name={training.name} /> : null}
        <FormatBadge format={training.format} />
        <AppText variant="h1">{training.name}</AppText>
        <AppText>{restoreLines(training.description)}</AppText>
      </View>

      <Card style={styles.buyCard}>
        <AppText variant="h1">{formatPrice(training.price)}</AppText>
        <Notice text="Bu sertifikat Elm və Təhsil Nazirliyinin dövlət sənədi deyil. O, mimedu.az platformasının təlimi bitirmə (iştirak) sertifikatıdır." />
        <InfoRows
          rows={[
            ...(dateLabel ? [['Tarix', countdown ? `${dateLabel} · ${countdown}` : dateLabel] as [string, string]] : []),
            ['Müddət', trainingDuration(training)],
            ...(training.lessonCount > 0 ? [['Dərs sayı', `${training.lessonCount} dərs`] as [string, string]] : []),
            [
              'Yer sayı',
              training.seatLimit === null ? 'Limitsiz' : `${training.seatsLeft} / ${training.seatLimit}`,
            ],
          ]}
        />
        {training.isEnrolled ? (
          <>
            <Button fullWidth icon="play-circle-outline" onPress={() => navigation.navigate('TrainingLessons', { id })}>
              Dərslərə keç
            </Button>
            <AppText variant="caption" tone="faint">
              Bu təlimə yazılmısınız — bütün dərslər açıqdır.
            </AppText>
          </>
        ) : training.isArchived ? (
          <Notice text="Bu təlim artıq keçirilib, qeydiyyat bağlıdır." />
        ) : canGetInApp(training.price) ? (
          <>
            <Button
              fullWidth
              icon="cart-plus"
              loading={pendingId === id}
              disabled={soldOut}
              onPress={() => add('Training', id)}
            >
              {soldOut ? 'Yer qalmayıb' : 'Səbətə əlavə et'}
            </Button>
            <AppText variant="caption" tone="faint">
              Yazılmaq üçün əlaqə nömrəsi istənilir.
            </AppText>
          </>
        ) : (
          <Notice text={PURCHASE_UNAVAILABLE_TEXT} />
        )}
      </Card>

      {syllabus.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="h2" accessibilityRole="header">
            Proqram
          </AppText>
          {syllabus.map((item, index) => (
            <Card key={item.id} style={styles.syllabusItem}>
              <View style={styles.number}>
                <AppText style={styles.numberText}>{String(index + 1).padStart(2, '0')}</AppText>
              </View>
              <AppText style={styles.flex}>{item.text}</AppText>
            </Card>
          ))}
        </View>
      ) : null}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md },
  buyCard: { gap: spacing.lg },
  section: { gap: spacing.md },
  syllabusItem: { flexDirection: 'row', gap: spacing.lg, padding: spacing.lg, alignItems: 'flex-start' },
  number: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: palette.online.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontFamily: fonts.bold, fontSize: 13, color: palette.brand.blueDark },
  flex: { flex: 1 },
});
