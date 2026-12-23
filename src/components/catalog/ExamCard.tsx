import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Button, Card, PriceBadge, StatusBadge } from '../ui';
import { formatNumber, formatPrice } from '../../lib/format';
import { canGetInApp } from '../../lib/payment';
import { PurchaseUnavailable } from './PurchaseUnavailable';
import { fonts, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Exam } from '../../types';

interface ExamCardProps {
  exam: Exam;
  busy?: boolean;
  onOpen: () => void;
  onOpenAuthor?: () => void;
  onAddToCart: () => void;
}

export const ExamCard = memo(function ExamCardView({
  exam,
  busy = false,
  onOpen,
  onOpenAuthor,
  onAddToCart,
}: ExamCardProps) {
  const { app } = useAppTheme();

  return (
    <Card onPress={onOpen} accessibilityLabel={exam.name} style={styles.card}>
      <View style={styles.badges}>
        <StatusBadge tone="info">{exam.durationMinutes} dəq</StatusBadge>
        <PriceBadge isPaid={exam.isPaid} price={exam.price} />
        {exam.isPurchased ? <StatusBadge tone="free">Alınıb</StatusBadge> : null}
      </View>

      <AppText variant="label" tone="heading" style={styles.title}>
        {exam.name}
      </AppText>
      <AppText variant="small" tone="muted">
        {exam.subject}
        {exam.grade !== null ? ` · ${exam.grade}-ci sinif` : ''}
      </AppText>

      <Pressable
        onPress={onOpenAuthor}
        disabled={!onOpenAuthor}
        accessibilityRole="link"
        accessibilityLabel={`Müəllif: ${exam.authorName}`}
        style={styles.author}
      >
        <Avatar name={exam.authorName} size="sm" />
        <AppText variant="small" style={[styles.authorName, { color: app.textSecondary }]} numberOfLines={1}>
          {exam.authorName}
        </AppText>
      </Pressable>

      <AppText variant="caption" tone="faint">
        {exam.questionCount} sual · keçid balı {exam.passPercent}% · {formatNumber(exam.attemptCount)} cəhd
      </AppText>

      <View style={[styles.footer, { borderTopColor: app.borderLight }]}>
        {exam.canAccess ? (
          <Button size="sm" fullWidth onPress={onOpen}>
            Sınağa başla
          </Button>
        ) : canGetInApp(exam.price) ? (
          <Button size="sm" fullWidth loading={busy} onPress={onAddToCart}>
            {`Səbətə əlavə et · ${formatPrice(exam.price)}`}
          </Button>
        ) : (
          <PurchaseUnavailable />
        )}
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  title: { fontSize: 16, lineHeight: 22, marginTop: spacing.xs },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  authorName: { flex: 1, fontFamily: fonts.medium },
  footer: { borderTopWidth: 1, paddingTop: spacing.md, marginTop: spacing.xs },
});
