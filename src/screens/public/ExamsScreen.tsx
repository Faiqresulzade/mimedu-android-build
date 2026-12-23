import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { examsApi } from '../../api';
import { AppText } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ExamCard } from '../../components/catalog/ExamCard';
import { FilterSheet } from '../../components/catalog/FilterSheet';
import { ListFooter } from '../../components/catalog/ListFooter';
import { SearchFilterBar } from '../../components/catalog/SearchFilterBar';
import { useAddToCart } from '../../hooks/useAddToCart';
import { usePagedQuery } from '../../hooks/usePagedQuery';
import { filterSummary, gradeOptions, paidOptions, subjectOptions } from '../../lib/filters';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Exam, ExamQuery } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function ExamsScreen({ navigation }: RootStackScreenProps<'Exams'>) {
  const { app } = useAppTheme();
  const sheetRef = useRef<BottomSheetModal>(null);

  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState<string | null>(null);
  const [grade, setGrade] = useState<number | null>(null);
  const [isPaid, setIsPaid] = useState<boolean | null>(null);

  const filters: ExamQuery = useMemo(
    () => ({
      search: search || undefined,
      subject: subject ?? undefined,
      grade: grade ?? undefined,
      isPaid: isPaid ?? undefined,
    }),
    [search, subject, grade, isPaid],
  );

  const { query, items, totalCount, loadMore } = usePagedQuery(queryKeys.exams(filters), (page, pageSize) =>
    examsApi.list({ ...filters, page, pageSize }),
  );
  const { add, pendingId } = useAddToCart();

  const activeCount = [subject, grade, isPaid].filter(value => value !== null).length;

  const clear = useCallback(() => {
    setSubject(null);
    setGrade(null);
    setIsPaid(null);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Exam }) => (
      <ExamCard
        exam={item}
        busy={pendingId === item.id}
        onOpen={() => navigation.navigate('ExamDetail', { id: item.id })}
        onOpenAuthor={() => navigation.navigate('Author', { id: item.authorId })}
        onAddToCart={() => add('Exam', item.id)}
      />
    ),
    [add, navigation, pendingId],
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
            <AppText variant="small" tone="muted">
              Müəllimlərin hazırladığı vaxt limitli sınaq imtahanları. Nəticə fənn üzrə ayrıca
              göstərilir, keçid balından yuxarı nəticəyə sertifikat verilir.
            </AppText>
            <SearchFilterBar
              search={search}
              onSearch={setSearch}
              placeholder="Sınaq axtar…"
              activeFilterCount={activeCount}
              onOpenFilters={() => sheetRef.current?.present()}
            />
            {!query.isLoading && !query.error ? (
              <AppText variant="small" tone="muted">
                {filterSummary(subject, grade, totalCount, 'sınaq')}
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
            emptyTitle="Bu filtrə uyğun sınaq tapılmadı"
            emptyText="Fənn və ya sinif seçimini dəyişib yenidən yoxlayın."
            errorFallback="Sınaqlar yüklənmədi."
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
        summary={filterSummary(subject, grade, totalCount, 'sınaq')}
        groups={[
          { key: 'subject', title: 'Fənn', options: subjectOptions, value: subject, onChange: setSubject },
          { key: 'grade', title: 'Sinif', options: gradeOptions, value: grade, onChange: setGrade },
          { key: 'paid', title: 'Qiymət', options: paidOptions, value: isPaid, onChange: setIsPaid },
        ]}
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
