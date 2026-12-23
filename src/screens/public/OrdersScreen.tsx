import React, { useCallback } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ordersApi } from '../../api';
import { AppText, Button, Card, StatusBadge, type StatusTone } from '../../components/ui';
import { InfoRows } from '../../components/InfoRows';
import { QueryState } from '../../components/QueryState';
import { formatDateTime, formatPrice } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import { useAuth } from '../../hooks/useAuth';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Order, OrderStatus } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';
import { itemTypeLabels } from './CartScreen';

const STATUS: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  Paid: { label: 'Ödənilib', tone: 'free' },
  Pending: { label: 'Gözləyir', tone: 'paid' },
  Failed: { label: 'Uğursuz', tone: 'danger' },
  Cancelled: { label: 'Ləğv edilib', tone: 'neutral' },
  Refunded: { label: 'Qaytarılıb', tone: 'info' },
};

/** Bankın qaytardığı qəbz sətirləri — yalnız dolu olanlar. */
function receiptRows(order: Order): [string, string][] {
  const rows: [string, string | null][] = [
    ['Ödəniş tarixi', order.paidAt ? formatDateTime(order.paidAt) : null],
    ['Kart', order.cardMask],
    ['RRN', order.rrn],
    ['Təsdiq kodu', order.approvalCode],
  ];
  return rows.filter((row): row is [string, string] => Boolean(row[1]));
}

export function OrdersScreen({ navigation }: RootStackScreenProps<'Orders'>) {
  const { isPupil } = useAuth();
  const { app } = useAppTheme();
  const query = useQuery({ queryKey: queryKeys.orders, queryFn: ordersApi.mine });

  const renderItem = useCallback(
    ({ item: order }: { item: Order }) => (
      <Card style={styles.card}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <AppText variant="h3">{order.code}</AppText>
            <AppText variant="caption" tone="faint">
              {formatDateTime(order.createdAt)}
              {order.customerName ? ` · ${order.customerName}` : ''}
            </AppText>
          </View>
          <View style={styles.right}>
            <StatusBadge tone={STATUS[order.status]?.tone}>{STATUS[order.status]?.label ?? order.status}</StatusBadge>
            <AppText variant="h3">{formatPrice(order.totalAmount)}</AppText>
          </View>
        </View>
        <View style={[styles.items, { borderTopColor: app.borderLight }]}>
          {order.items.map(item => (
            <View key={item.id} style={styles.itemRow}>
              <AppText variant="small" style={styles.flex} numberOfLines={2}>
                {item.name}
                <AppText variant="caption" tone="faint">
                  {'  '}
                  {itemTypeLabels[item.itemType]}
                </AppText>
              </AppText>
              <AppText variant="small" style={{ color: app.textSecondary }}>
                {formatPrice(item.price)}
              </AppText>
            </View>
          ))}
        </View>
        {order.status === 'Paid' && order.totalAmount > 0 && receiptRows(order).length > 0 ? (
          <InfoRows rows={receiptRows(order)} />
        ) : null}
        {order.status === 'Pending' ? (
          <AppText variant="caption" tone="muted">
            Bank təsdiqi gözlənilir. Kartdan pul çıxılıbsa, sifariş bir neçə dəqiqə ərzində avtomatik təsdiqlənəcək;
            ödənilməyən sifariş 24 saatdan sonra ləğv olunur.
          </AppText>
        ) : null}
      </Card>
    ),
    [app],
  );

  return (
    <FlatList
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
      data={query.data ?? []}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListEmptyComponent={
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          isEmpty
          emptyTitle="Hələ sifarişiniz yoxdur"
          emptyText="Səbətə məhsul əlavə edib ödənişi tamamladıqda sifarişlər burada görünəcək."
          emptyAction={
            <Button size="sm" onPress={() => navigation.navigate('Main', { screen: isPupil ? 'PupilExams' : 'Trainings' })}>
              {isPupil ? 'Sınaqlara bax' : 'Təlimlərə bax'}
            </Button>
          }
          errorFallback="Sifarişlər yüklənmədi."
        />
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
  card: { gap: spacing.md },
  head: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end', gap: spacing.xs },
  flex: { flex: 1 },
  items: { borderTopWidth: 1, paddingTop: spacing.sm, gap: spacing.sm },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  separator: { height: spacing.md },
});
