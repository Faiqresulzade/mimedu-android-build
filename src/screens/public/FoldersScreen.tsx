import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { foldersApi } from '../../api';
import { AppText, Button, Card, StatusBadge } from '../../components/ui';
import { Poster } from '../../components/Poster';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { formatDate, formatPrice } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import type { MainTabScreenProps } from '../../navigation/types';

export function FoldersScreen({ navigation }: MainTabScreenProps<'Folders'>) {
  const query = useQuery({ queryKey: queryKeys.folders, queryFn: foldersApi.list });
  const folders = query.data ?? [];

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <AppText variant="small" tone="muted">
        Fənn üzrə hazır, redaktə edilə bilən materiallar bir yerdə. Qovluqlar yalnız ixtisası təsdiqlənmiş müəllimlər
        üçündür.
      </AppText>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        isEmpty={folders.length === 0}
        emptyTitle="Qovluqlar tezliklə burada olacaq"
        errorFallback="Qovluqlar yüklənmədi."
      >
        {folders.map(folder => {
          const open = () => navigation.navigate('FolderDetail', { id: folder.id });
          return (
            <Card key={folder.id} onPress={open} accessibilityLabel={folder.name} style={styles.card}>
              {folder.posterUrl ? <Poster path={folder.posterUrl} name={folder.name} /> : null}
              <View style={styles.badges}>
                <StatusBadge tone="info">{folder.subject}</StatusBadge>
                {folder.hasAccess ? (
                  <StatusBadge tone="free">{`${formatDate(folder.myAccessUntil)}-dək açıqdır`}</StatusBadge>
                ) : null}
              </View>
              <AppText variant="h3">{folder.name}</AppText>
              <AppText variant="small" tone="muted" numberOfLines={3}>
                {folder.description}
              </AppText>
              <View style={styles.footer}>
                <AppText variant="h3">
                  {formatPrice(folder.price)}
                  <AppText variant="small" tone="muted">
                    {' '}
                    / {folder.durationDays} gün
                  </AppText>
                </AppText>
                <Button size="sm" onPress={open}>
                  {folder.hasAccess ? 'Qovluğu aç' : 'Ətraflı'}
                </Button>
              </View>
            </Card>
          );
        })}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
});
