import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { resourcesApi } from '../../api';
import { getPassedResourceIds } from '../../api/pending';
import { AppText, Button, Card, PriceBadge, StatCard, StatusBadge } from '../../components/ui';
import { DeleteResourceButton } from '../../components/DeleteResourceButton';
import { AuthorLink } from '../../components/AuthorLink';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { VideoEmbed } from '../../components/VideoEmbed';
import { accessLabel } from '../../components/catalog/ResourceCard';
import { IN_APP_PURCHASES_ENABLED, PURCHASE_UNAVAILABLE_TEXT, canGetInApp } from '../../lib/payment';
import { useAddToCart } from '../../hooks/useAddToCart';
import { useAuth } from '../../hooks/useAuth';
import { useDownload } from '../../hooks/useDownload';
import { useLoginRedirect } from '../../hooks/useLoginRedirect';
import { formatNumber, formatPrice, resourceTypeLabel } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

export function ResourceDetailScreen({ navigation, route }: RootStackScreenProps<'ResourceDetail'>) {
  const { id } = route.params;
  const { user, isAuthenticated, isAdmin } = useAuth();
  const requireLogin = useLoginRedirect();
  const { add, pendingId: addingId } = useAddToCart();

  const query = useQuery({ queryKey: queryKeys.resource(id), queryFn: () => resourcesApi.get(id) });
  const resource = query.data;

  const quizQuery = useQuery({
    queryKey: queryKeys.resourceQuiz(id),
    queryFn: () => resourcesApi.quizMeta(id),
    enabled: Boolean(resource?.hasQuiz),
  });

  // 403 → satın alma təklifi (veb-də sadəcə toast idi).
  const offerPurchase = useCallback(() => {
    if (!IN_APP_PURCHASES_ENABLED) {
      Alert.alert('Resurs hesabınızda yoxdur', PURCHASE_UNAVAILABLE_TEXT);
      return;
    }
    Alert.alert('Satın alma tələb olunur', 'Bu resursu endirmək üçün əvvəlcə satın alın.', [
      { text: 'Ləğv et', style: 'cancel' },
      { text: 'Səbətə əlavə et', onPress: () => add('Resource', id) },
    ]);
  }, [add, id]);
  const { download, pendingId: downloadingId } = useDownload(offerPurchase);

  const [passed, setPassed] = useState(false);
  useEffect(() => {
    getPassedResourceIds(user?.id).then(ids => setPassed(ids.has(id)));
  }, [user?.id, id]);

  useLayoutEffect(() => {
    if (resource) navigation.setOptions({ title: resourceTypeLabel(resource.type) });
  }, [navigation, resource]);

  if (!resource) {
    return (
      <ScreenScroll>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch} errorFallback="Resurs tapılmadı." />
      </ScreenScroll>
    );
  }

  const busy = addingId === id || downloadingId === id;
  const quiz = quizQuery.data;

  function startQuiz() {
    if (!isAuthenticated) {
      requireLogin();
      return;
    }
    navigation.navigate('Quiz', { resourceId: id });
  }

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <View style={styles.badges}>
        <StatusBadge tone="neutral">{resourceTypeLabel(resource.type)}</StatusBadge>
        <PriceBadge isPaid={resource.isPaid} price={resource.price} />
        {resource.isPurchased ? <StatusBadge tone="free">Alınıb</StatusBadge> : null}
        {resource.status !== 'Approved' ? (
          <StatusBadge tone={resource.status === 'Pending' ? 'info' : 'danger'}>
            {resource.status === 'Pending' ? 'Moderasiyada' : 'Rədd edilib'}
          </StatusBadge>
        ) : null}
      </View>

      <AppText variant="h1">{resource.name}</AppText>
      <AppText>
        {resourceTypeLabel(resource.type)} formatında material. {resource.subject} fənni, {resource.grade}-ci sinif
        kurikulumuna uyğun hazırlanıb.{' '}
        {resource.isLinkBased
          ? 'Materiala keçid link vasitəsilə açılır.'
          : 'Dərsdə çap edilmiş şəkildə və ya ekranda işlədilə bilər.'}
      </AppText>

      {/* Pulsuz video/linkdə `externalUrl` dolu gəlir; ödənişli və alınmayıbsa null. */}
      {resource.externalUrl && resource.type === 'Video' ? (
        <VideoEmbed url={resource.externalUrl} title={resource.name} />
      ) : null}
      {resource.isLinkBased && resource.isPaid && !resource.externalUrl ? (
        <Notice text="Bu video dərsin linki satın aldıqdan sonra açılır." />
      ) : null}
      {resource.status === 'Rejected' && resource.rejectionReason ? (
        <Notice tone="danger" text={`Rədd səbəbi: ${resource.rejectionReason}`} />
      ) : null}

      <Card style={styles.buyCard}>
        <AppText variant="h1">{resource.isPaid ? formatPrice(resource.price) : 'Pulsuz'}</AppText>
        {resource.canAccess ? (
          <Button fullWidth icon={resource.isLinkBased ? 'open-in-new' : 'download'} loading={busy} onPress={() => download(id)}>
            {accessLabel(resource, true)}
          </Button>
        ) : canGetInApp(resource.price) ? (
          <Button fullWidth icon="cart-plus" loading={busy} onPress={() => add('Resource', id)}>
            Səbətə əlavə et
          </Button>
        ) : (
          <Notice text={PURCHASE_UNAVAILABLE_TEXT} />
        )}
        {resource.originalFileName && resource.canAccess ? (
          <AppText variant="caption" tone="faint">
            Fayl: {resource.originalFileName}
          </AppText>
        ) : null}
        {isAdmin || (user && user.id === resource.authorId) ? (
          <DeleteResourceButton
            fullWidth
            resourceId={id}
            resourceName={resource.name}
            onDeleted={() => navigation.goBack()}
          />
        ) : null}
      </Card>

      <View style={styles.stats}>
        <StatCard label="Fənn" value={resource.subject} />
        <StatCard label="Sinif" value={`${resource.grade}-ci`} />
      </View>
      <View style={styles.stats}>
        <StatCard label="Tip" value={resourceTypeLabel(resource.type)} />
        <StatCard label={resource.isLinkBased ? 'Baxış' : 'Endirmə'} value={formatNumber(resource.downloads)} />
      </View>

      {quiz ? (
        <Card style={styles.quiz}>
          <View style={styles.flex}>
            <AppText variant="h3">İmtahan</AppText>
            <AppText variant="small" tone="muted">
              {quiz.questionCount} sual · keçid balı {quiz.passPercent}%
            </AppText>
          </View>
          {passed ? (
            <View style={styles.quizActions}>
              <StatusBadge tone="free">İmtahan keçilib</StatusBadge>
              <Button variant="secondary" size="sm" onPress={startQuiz}>
                Yenidən keç
              </Button>
            </View>
          ) : (
            <Button size="sm" onPress={startQuiz}>
              İmtahana başla
            </Button>
          )}
        </Card>
      ) : null}

      <AuthorLink
        name={resource.authorName}
        subtitle={resource.authorSubject ? `${resource.authorSubject} müəllimi` : 'mimedu.az müəllifi'}
        verified={resource.authorVerified}
        onPress={() => navigation.navigate('Author', { id: resource.authorId })}
      />
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  buyCard: { gap: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.md },
  quiz: { gap: spacing.md },
  quizActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' },
  flex: { gap: 4 },
});
