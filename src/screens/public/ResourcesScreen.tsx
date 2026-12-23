import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { resourcesApi } from '../../api';
import { getPassedResourceIds } from '../../api/pending';
import { AppText } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ResourceCard } from '../../components/catalog/ResourceCard';
import { FilterSheet } from '../../components/catalog/FilterSheet';
import { ListFooter } from '../../components/catalog/ListFooter';
import { SearchFilterBar } from '../../components/catalog/SearchFilterBar';
import { useAddToCart } from '../../hooks/useAddToCart';
import { useAuth } from '../../hooks/useAuth';
import { useDownload } from '../../hooks/useDownload';
import { usePagedQuery } from '../../hooks/usePagedQuery';
import {
  filterSummary,
  gradeOptions,
  paidOptions,
  resourceTypeOptions,
} from '../../lib/filters';
import { useAvailableSubjects } from '../../hooks/useAvailableSubjects';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Resource, ResourceQuery, ResourceType } from '../../types';
import type { MainTabScreenProps } from '../../navigation/types';

const pupilTypes = resourceTypeOptions.filter(
  option => option.value === null || option.value === 'Video' || option.value === 'ExternalLink',
);

export function ResourcesScreen({ navigation }: MainTabScreenProps<'Resources'>) {
  const { app } = useAppTheme();
  const { user, isAuthenticated, isPupil } = useAuth();
  const sheetRef = useRef<BottomSheetModal>(null);

  const [search, setSearch] = useState('');
  const subjects = useAvailableSubjects();
  const [subject, setSubject] = useState<string | null>(null);
  const [grade, setGrade] = useState<number | null>(null);
  const [type, setType] = useState<ResourceType | null>(null);
  const [isPaid, setIsPaid] = useState<boolean | null>(null);

  const filters: ResourceQuery = useMemo(
    () => ({
      search: search || undefined,
      subject: subject ?? undefined,
      grade: grade ?? undefined,
      type: type ?? undefined,
      isPaid: isPaid ?? undefined,
    }),
    [search, subject, grade, type, isPaid],
  );

  const { query, items, totalCount, loadMore } = usePagedQuery(queryKeys.resources(filters), (page, pageSize) =>
    resourcesApi.list({ ...filters, page, pageSize }),
  );

  const { add, pendingId: addingId } = useAddToCart();
  const { download, pendingId: downloadingId } = useDownload(id =>
    navigation.navigate('ResourceDetail', { id }),
  );

  const [passedIds, setPassedIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    getPassedResourceIds(user?.id).then(setPassedIds);
  }, [user?.id]);

  const activeCount = [subject, grade, type, isPaid].filter(value => value !== null).length;

  const clear = useCallback(() => {
    setSubject(null);
    setGrade(null);
    setType(null);
    setIsPaid(null);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Resource }) => (
      <ResourceCard
        resource={item}
        showQuizState={isAuthenticated}
        quizPassed={passedIds.has(item.id)}
        busy={addingId === item.id || downloadingId === item.id}
        onOpen={() => navigation.navigate('ResourceDetail', { id: item.id })}
        onOpenAuthor={() => navigation.navigate('Author', { id: item.authorId })}
        onAddToCart={() => add('Resource', item.id)}
        onDownload={() => download(item.id)}
      />
    ),
    [add, addingId, download, downloadingId, isAuthenticated, navigation, passedIds],
  );

  return (
    <>
      <FlatList
        style={{ backgroundColor: app.background }}
        contentContainerStyle={styles.content}
        data={items}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={Separator}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <SearchFilterBar
              search={search}
              onSearch={setSearch}
              placeholder="Resurs axtar…"
              activeFilterCount={activeCount}
              onOpenFilters={() => sheetRef.current?.present()}
            />
            {!query.isLoading && !query.error ? (
              <AppText variant="small" tone="muted">
                {filterSummary(subject, grade, totalCount, 'resurs')}
              </AppText>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <QueryState
            isLoading={query.isLoading}
            error={query.error}
            onRetry={query.refetch}
            isEmpty
            emptyTitle={isPupil && !activeCount && !search ? 'Hələ heç nə yoxdur' : 'Bu filtrə uyğun resurs tapılmadı'}
            emptyText={
              isPupil && !activeCount && !search
                ? 'Müəllimlər video və oyun əlavə etdikcə burada görünəcək.'
                : 'Fənn və ya sinif seçimini dəyişib yenidən yoxlayın.'
            }
            errorFallback="Resurslar yüklənmədi."
          />
        }
        ListFooterComponent={<ListFooter loading={query.isFetchingNextPage} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={query.refetch}
            colors={[app.primary]}
          />
        }
        initialNumToRender={4}
        windowSize={7}
        removeClippedSubviews
      />

      <FilterSheet
        ref={sheetRef}
        onClear={clear}
        summary={filterSummary(subject, grade, totalCount, 'resurs')}
        groups={[
          { key: 'subject', title: 'Fənn', options: subjects, value: subject, onChange: setSubject },
          { key: 'grade', title: 'Sinif', options: gradeOptions, value: grade, onChange: setGrade },
          { key: 'type', title: 'Tip', options: isPupil ? pupilTypes : resourceTypeOptions, value: type, onChange: setType },
          { key: 'paid', title: 'Qiymət', options: paidOptions, value: isPaid, onChange: setIsPaid },
        ].filter(group => !isPupil || group.key !== 'paid')}
      />
    </>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { gap: spacing.md, marginBottom: spacing.lg },
  separator: { height: spacing.md },
});
