import React from 'react';
import { StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { foldersApi } from '../../api';
import { AppText, Button, Card, StatusBadge } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { formatDate } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

/** Aldığım müəllim qovluqları: müddət və keçid. */
export function MyFoldersScreen({ navigation }: RootStackScreenProps<'MyFolders'>) {
  const query = useQuery({ queryKey: queryKeys.myFolders, queryFn: foldersApi.mine });
  const folders = query.data ?? [];
  return (
    <ScreenScroll onRefresh={query.refetch}>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        isEmpty={folders.length === 0}
        emptyTitle="Hələ qovluğunuz yoxdur"
        emptyAction={
          <Button size="sm" onPress={() => navigation.navigate('Main', { screen: 'Folders' })}>
            Müəllim qovluqlarına bax
          </Button>
        }
        errorFallback="Qovluqlar yüklənmədi."
      >
        {folders.map(folder => (
          <Card key={folder.id} style={styles.card}>
            <AppText variant="h3">{folder.name}</AppText>
            <StatusBadge tone={folder.hasAccess ? 'free' : 'neutral'}>
              {`${folder.hasAccess ? 'Aktivdir' : 'Bitib'}: ${formatDate(folder.myAccessUntil)}`}
            </StatusBadge>
            <Button size="sm" onPress={() => navigation.navigate('FolderDetail', { id: folder.id })}>
              {folder.hasAccess ? 'Qovluğu aç' : 'Ətraflı'}
            </Button>
          </Card>
        ))}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.md } });
