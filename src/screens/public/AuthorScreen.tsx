import React, { useCallback, useLayoutEffect } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { resourcesApi } from '../../api';
import { AppText, Avatar, Card, EmptyState, StatCard } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ResourceCard } from '../../components/catalog/ResourceCard';
import { useAddToCart } from '../../hooks/useAddToCart';
import { useDownload } from '../../hooks/useDownload';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { formatNumber } from '../../lib/format';
import { IN_APP_PURCHASES_ENABLED, PURCHASE_UNAVAILABLE_TEXT } from '../../lib/payment';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Resource } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function AuthorScreen({ navigation, route }: RootStackScreenProps<'Author'>) {
  const { id } = route.params;
  const { app } = useAppTheme();
  const query = useQuery({ queryKey: queryKeys.author(id), queryFn: () => resourcesApi.byAuthor(id) });
  const profile = query.data;
  const { add, pendingId: addingId } = useAddToCart();
  const { download, pendingId: downloadingId } = useDownload(resourceId =>
    IN_APP_PURCHASES_ENABLED
      ? Alert.alert('Satın alma tələb olunur', 'Bu resursu endirmək üçün əvvəlcə satın alın.', [
          { text: 'Ləğv et', style: 'cancel' },
          { text: 'Səbətə əlavə et', onPress: () => add('Resource', resourceId) },
        ])
      : Alert.alert('Resurs hesabınızda yoxdur', PURCHASE_UNAVAILABLE_TEXT),
  );

  useLayoutEffect(() => {
    if (profile) navigation.setOptions({ title: profile.fullName });
  }, [navigation, profile]);

  const renderItem = useCallback(
    ({ item }: { item: Resource }) => (
      <ResourceCard
        resource={item}
        busy={addingId === item.id || downloadingId === item.id}
        onOpen={() => navigation.navigate('ResourceDetail', { id: item.id })}
        onAddToCart={() => add('Resource', item.id)}
        onDownload={() => download(item.id)}
      />
    ),
    [add, addingId, download, downloadingId, navigation],
  );

  return (
    <FlatList
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
      data={profile?.resources ?? []}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={
        profile ? (
          <View style={styles.header}>
            <Card style={styles.profile}>
              <Avatar name={profile.fullName} size="lg" />
              <View style={styles.flex}>
                <AppText variant="h2">{profile.fullName}</AppText>
                <AppText variant="small" tone="muted">
                  {profile.subject ? `${profile.subject} müəllimi · ` : ''}mimedu.az müəllifi
                </AppText>
                {profile.isVerified ? <VerifiedBadge /> : null}
              </View>
            </Card>
            <View style={styles.stats}>
              <StatCard label="Resurs sayı" value={formatNumber(profile.resourceCount)} />
              <StatCard label="Ümumi endirmə" value={formatNumber(profile.totalDownloads)} />
            </View>
            <AppText variant="h3" accessibilityRole="header">
              Bu müəllifin resursları
            </AppText>
          </View>
        ) : null
      }
      ListEmptyComponent={
        profile ? (
          <EmptyState title="Bu müəllifin təsdiqlənmiş resursu yoxdur" />
        ) : (
          <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch} errorFallback="Müəllif tapılmadı." />
        )
      }
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} colors={[app.primary]} />}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { gap: spacing.md, marginBottom: spacing.lg },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  stats: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1, gap: 4 },
  separator: { height: spacing.md },
});
