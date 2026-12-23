import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card, FormatBadge } from '../ui';
import { Poster } from '../Poster';
import { trainingDuration } from '../../lib/trainingDuration';
import { isTrainingOver, trainingCountdown, trainingDateLabel } from '../../lib/trainingDates';
import { formatPrice } from '../../lib/format';
import { canGetInApp } from '../../lib/payment';
import { PurchaseUnavailable } from './PurchaseUnavailable';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Training } from '../../types';

interface TrainingCardProps {
  training: Training;
  adding?: boolean;
  onOpen: () => void;
  onAddToCart: () => void;
}

export const TrainingCard = memo(function TrainingCardView({
  training,
  adding,
  onOpen,
  onAddToCart,
}: TrainingCardProps) {
  const { app } = useAppTheme();
  const soldOut = training.seatsLeft !== null && training.seatsLeft <= 0;

  return (
    <Card onPress={onOpen} accessibilityLabel={training.name} style={styles.card}>
      {training.posterUrl ? <Poster path={training.posterUrl} name={training.name} /> : null}
      <View style={styles.top}>
        <FormatBadge format={training.format} />
        <AppText variant="caption" tone="faint">
          {trainingDuration(training)}
        </AppText>
      </View>

      <AppText variant="h3">{training.name}</AppText>
      <AppText variant="small" tone="muted" numberOfLines={3}>
        {training.description}
      </AppText>

      {trainingDateLabel(training) ? (
        <AppText variant="label" tone="heading">
          {trainingDateLabel(training)}
          {trainingCountdown(training) ? <AppText variant="label" tone="primary"> · {trainingCountdown(training)}</AppText> : null}
          {isTrainingOver(training) ? <AppText variant="label" tone="muted"> · keçirilib</AppText> : null}
        </AppText>
      ) : null}
      <AppText variant="small" style={{ color: app.textSecondary }}>
        {training.seatLimit === null
          ? 'Yer sayı limitsiz'
          : `${training.seatsLeft} boş yer / ${training.seatLimit} yer`}
      </AppText>

      <View style={[styles.footer, { borderTopColor: app.borderLight }]}>
        <AppText variant="h3">{formatPrice(training.price)}</AppText>
        {canGetInApp(training.price) ? (
          <Button size="sm" onPress={onAddToCart} loading={adding} disabled={soldOut}>
            {soldOut ? 'Yer yoxdur' : 'Səbətə əlavə et'}
          </Button>
        ) : (
          <PurchaseUnavailable style={styles.unavailable} />
        )}
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderTopWidth: 1,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
  },
  unavailable: { flex: 1, textAlign: 'right' },
});
