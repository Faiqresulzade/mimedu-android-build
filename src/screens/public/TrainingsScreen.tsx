import React, { useCallback } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { trainingsApi } from '../../api';
import { AppText } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { TrainingCard } from '../../components/catalog/TrainingCard';
import { useAddToCart } from '../../hooks/useAddToCart';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Training } from '../../types';
import type { MainTabScreenProps } from '../../navigation/types';

export function TrainingsScreen({ navigation }: MainTabScreenProps<'Trainings'>) {
  const { app } = useAppTheme();
  const query = useQuery({ queryKey: queryKeys.trainings, queryFn: trainingsApi.list });
  const { add, pendingId } = useAddToCart();

  const renderItem = useCallback(
    ({ item }: { item: Training }) => (
      <TrainingCard
        training={item}
        adding={pendingId === item.id}
        onOpen={() => navigation.navigate('TrainingDetail', { id: item.id })}
        onAddToCart={() => add('Training', item.id)}
      />
    ),
    [add, navigation, pendingId],
  );

  return (
    <FlatList
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
      data={(query.data ?? []).filter(item => !item.isArchived)}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={
        <AppText variant="small" tone="muted" style={styles.intro}>
          Canlı, onlayn, hibrid və video formatda təlimlər. Hər təlimin sonunda koda görə yoxlanılan
          sertifikat verilir.
        </AppText>
      }
      ListEmptyComponent={
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          isEmpty
          emptyTitle="Hazırda aktiv təlim yoxdur"
          errorFallback="Təlimlər yüklənmədi."
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={query.refetch}
          colors={[app.primary]}
        />
      }
      initialNumToRender={4}
      windowSize={7}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  intro: { marginBottom: spacing.lg },
  separator: { height: spacing.md },
});
