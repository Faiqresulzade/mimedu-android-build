import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Button, Card, PriceBadge, StatusBadge } from '../ui';
import { formatNumber, resourceTypeLabel } from '../../lib/format';
import { subjectLabel } from '../../lib/constants';
import { canGetInApp } from '../../lib/payment';
import { PurchaseUnavailable } from './PurchaseUnavailable';
import { VerifiedBadge } from '../VerifiedBadge';
import { fonts, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Resource } from '../../types';

/** Veb `ResourceCard`-dakı düymə mətni məntiqi. */
export function accessLabel(resource: Pick<Resource, 'type' | 'isPaid' | 'isLinkBased'>, short = false) {
  if (resource.type === 'Video') return resource.isPaid || short ? 'İzlə' : 'Pulsuz izlə';
  if (resource.isLinkBased) return resource.isPaid || short ? 'Materialı aç' : 'Pulsuz aç';
  return resource.isPaid || short ? 'Endir' : 'Pulsuz endir';
}

interface ResourceCardProps {
  resource: Resource;
  /** İstifadəçi bu resursun imtahanını keçibsə fərqli badge göstərilir. */
  quizPassed?: boolean;
  showQuizState?: boolean;
  busy?: boolean;
  onOpen: () => void;
  onOpenAuthor?: () => void;
  onAddToCart: () => void;
  onDownload: () => void;
}

export const ResourceCard = memo(function ResourceCardView({
  resource,
  quizPassed = false,
  showQuizState = false,
  busy = false,
  onOpen,
  onOpenAuthor,
  onAddToCart,
  onDownload,
}: ResourceCardProps) {
  const { app } = useAppTheme();

  return (
    <Card onPress={onOpen} accessibilityLabel={resource.name} style={styles.card}>
      <View style={styles.badges}>
        <StatusBadge tone="neutral">{resourceTypeLabel(resource.type)}</StatusBadge>
        <PriceBadge isPaid={resource.isPaid} price={resource.price} />
        {resource.isPurchased ? <StatusBadge tone="free">Alınıb</StatusBadge> : null}
        {resource.hasQuiz ? (
          <StatusBadge tone={showQuizState && quizPassed ? 'free' : 'info'}>
            {showQuizState && quizPassed ? 'İmtahan keçilib' : 'İmtahan var'}
          </StatusBadge>
        ) : null}
      </View>

      <AppText variant="label" tone="heading" style={styles.title}>
        {resource.name}
      </AppText>
      <AppText variant="small" tone="muted">
        {subjectLabel(resource.subject)} · {resource.grade}-ci sinif
      </AppText>

      <Pressable
        onPress={onOpenAuthor}
        disabled={!onOpenAuthor}
        accessibilityRole="link"
        accessibilityLabel={`Müəllif: ${resource.authorName}`}
        style={styles.author}
      >
        <Avatar name={resource.authorName} size="sm" />
        <AppText variant="small" style={[styles.authorName, { color: app.textSecondary }]} numberOfLines={1}>
          {resource.authorName}
        </AppText>
        {resource.authorVerified ? <VerifiedBadge compact /> : null}
      </Pressable>

      <AppText variant="caption" tone="faint">
        {formatNumber(resource.downloads)} {resource.isLinkBased ? 'baxış' : 'endirmə'}
      </AppText>

      <View style={[styles.footer, { borderTopColor: app.borderLight }]}>
        {/* canAccess: pulsuzdur, alınıb və ya sizinkidir — "Səbətə at" yalnız tərsində. */}
        {resource.canAccess ? (
          <Button size="sm" variant="secondary" fullWidth loading={busy} onPress={onDownload}>
            {accessLabel(resource)}
          </Button>
        ) : canGetInApp(resource.price) ? (
          <Button size="sm" fullWidth loading={busy} onPress={onAddToCart}>
            Səbətə əlavə et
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
