import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { adminApi } from '../../api';
import { AppText, Card, Input, SwitchRow } from '../../components/ui';
import { ListFooter } from '../../components/catalog/ListFooter';
import { QueryState } from '../../components/QueryState';
import { usePagedQuery } from '../../hooks/usePagedQuery';
import { formatDateTime } from '../../lib/format';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { RequestLog } from '../../types';

function statusTone(code: number) {
  if (code >= 500) return palette.danger;
  if (code >= 400) return palette.paid;
  return palette.free;
}

export function AdminLogsScreen() {
  const { app } = useAppTheme();
  const [path, setPath] = useState('');
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [applied, setApplied] = useState({ path: '', onlyErrors: false });
  const [expanded, setExpanded] = useState<number | null>(null);

  const { query, items, totalCount, loadMore } = usePagedQuery(['admin', 'logs', applied], (page, pageSize) =>
    adminApi.logs({ path: applied.path || undefined, onlyErrors: applied.onlyErrors || undefined, page, pageSize }),
  );

  const renderItem = useCallback(
    ({ item }: { item: RequestLog }) => {
      const tone = statusTone(item.statusCode);
      const open = expanded === item.id;
      return (
        <Card padded={false}>
          <Pressable
            onPress={() => setExpanded(open ? null : item.id)}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            style={styles.item}
          >
            <View style={[styles.code, { backgroundColor: tone.bg }]}>
              <AppText style={[styles.codeText, { color: tone.text }]}>{item.statusCode}</AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="small" numberOfLines={open ? undefined : 1}>
                <AppText variant="small" style={styles.bold}>{item.method}</AppText> {item.path}
                {item.queryString ?? ''}
              </AppText>
              <AppText variant="caption" tone="faint">
                {formatDateTime(item.createdAt)} · {item.durationMs} ms{item.userEmail ? ` · ${item.userEmail}` : ''}
              </AppText>
            </View>
          </Pressable>
          {open ? (
            <View style={[styles.details, { borderTopColor: app.borderLight }]}>
              {[
                ['Trace', item.traceId],
                ['IP', item.ipAddress],
                ['User-Agent', item.userAgent],
                ['İstisna', item.exceptionType],
                ['Sorğu', item.requestBody],
                ['Cavab', item.responseBody],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <View key={label} style={styles.detail}>
                    <AppText variant="caption" tone="muted">
                      {label}
                    </AppText>
                    <AppText variant="caption" selectable style={[styles.mono, { backgroundColor: app.chipBg }]}>
                      {value}
                    </AppText>
                  </View>
                ))}
            </View>
          ) : null}
        </Card>
      );
    },
    [app, expanded],
  );

  return (
    <FlatList
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={item => String(item.id)}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={styles.header}>
          <Input
            value={path}
            onChangeText={setPath}
            placeholder="Yol üzrə filtr, məs. /api/v1/cart"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => setApplied({ path: path.trim(), onlyErrors })}
          />
          <SwitchRow
            label="Yalnız xətalar"
            value={onlyErrors}
            onChange={value => {
              setOnlyErrors(value);
              setApplied({ path: path.trim(), onlyErrors: value });
            }}
          />
          {!query.isLoading ? (
            <AppText variant="small" tone="muted">
              {totalCount} qeyd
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
          emptyTitle="Qeyd tapılmadı"
          errorFallback="Loglar yüklənmədi."
        />
      }
      ListFooterComponent={<ListFooter loading={query.isFetchingNextPage} />}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      refreshControl={
        <RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage} onRefresh={query.refetch} colors={[app.primary]} />
      }
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { gap: spacing.md, marginBottom: spacing.lg },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, minHeight: 56 },
  code: { borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
  codeText: { fontFamily: fonts.bold, fontSize: 12 },
  flex: { flex: 1, gap: 2 },
  bold: { fontFamily: fonts.bold },
  details: { borderTopWidth: 1, padding: spacing.md, gap: spacing.sm },
  detail: { gap: 2 },
  mono: { fontFamily: 'monospace', borderRadius: radius.sm, padding: spacing.sm },
  separator: { height: spacing.sm },
});
