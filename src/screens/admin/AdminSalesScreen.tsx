import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, payoutsApi } from '../../api';
import { AppText, Button, Card, EmptyState, StatCard, StatusBadge, type StatusTone } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { toast } from '../../lib/toast';
import { formatDateTime, formatNumber, formatPrice } from '../../lib/format';
import { layout, fonts, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

import type { Order, OrderStatus } from '../../types';

const STATUS: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  Paid: { label: 'Ödənilib', tone: 'free' },
  Pending: { label: 'Gözləyir', tone: 'paid' },
  Failed: { label: 'Uğursuz', tone: 'danger' },
  Cancelled: { label: 'Ləğv edilib', tone: 'neutral' },
  Refunded: { label: 'Qaytarılıb', tone: 'info' },
};

export function AdminSalesScreen() {
  const { app } = useAppTheme();
  const sales = useQuery({ queryKey: ['admin', 'sales'], queryFn: adminApi.sales });
  const orders = useQuery({ queryKey: ['admin', 'orders'], queryFn: adminApi.orders });
  const refetch = () => Promise.all([sales.refetch(), orders.refetch()]);
  const client = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function run(order: Order, question: string, ok: string, action: () => Promise<unknown>, done: string) {
    if (!(await confirm(question, `${order.customerName ?? '—'} · ${formatPrice(order.totalAmount)}`, ok))) return;
    setBusyId(order.id);
    try {
      await action();
      toast(done, 'success');
      client.invalidateQueries({ queryKey: ['admin'] });
    } catch (err) {
      toast(apiErrorMessage(err, 'Əməliyyat alınmadı.'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  /** Pul karta qaytarılır (AzeriCard), məhsula giriş bağlanır, müəllif payı balansdan çıxır. */
  const refund = (order: Order) =>
    run(order, `${order.code}: məbləğ karta qaytarılsın?`, 'Qaytar', () => payoutsApi.adminRefund(order.id), 'Ödəniş qaytarıldı.');

  /** Sınaq sifarişi siyahıdan çıxır, yuxarıdakı məbləğlər yenidən hesablanır. */
  const removeDemo = (order: Order) =>
    run(order, `${order.code} sınaq sifarişi silinsin?`, 'Sil', () => payoutsApi.adminRemoveDemo(order.id), 'Sınaq sifarişi silindi.');

  const s = sales.data;
  const list = orders.data ?? [];

  return (
    <ScreenScroll onRefresh={refetch}>
      <QueryState
        isLoading={sales.isLoading || orders.isLoading}
        error={sales.error ?? orders.error}
        onRetry={refetch}
        errorFallback="Satış məlumatı yüklənmədi."
      >
        {s ? (
          <>
            <View style={styles.row}>
              <StatCard label="Ümumi satış" value={formatPrice(s.gmv)} />
              <StatCard label="Platforma komissiyası" value={formatPrice(s.commissionTotal)} hint={`${Math.round(s.commissionPercent * 100)}%`} />
            </View>
            <View style={styles.row}>
              <StatCard label="Müəlliflərə ödəniləcək" value={formatPrice(s.authorPayoutTotal)} />
              <StatCard label="Sifariş / məhsul" value={`${formatNumber(s.orderCount)} / ${formatNumber(s.itemCount)}`} />
            </View>
            <View style={styles.row}>
              <StatCard label="Resurs gəliri" value={formatPrice(s.resourceRevenue)} />
              <StatCard label="Təlim gəliri" value={formatPrice(s.trainingRevenue)} />
            </View>
          </>
        ) : null}

        <AppText variant="h3">Sifarişlər</AppText>
        {list.length === 0 ? (
          <EmptyState title="Hələ sifariş yoxdur" />
        ) : (
          <Card padded={false}>
            {list.map((order, index) => (
              <View key={order.id} style={[styles.item, index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]]}>
                <View style={styles.flex}>
                  <AppText variant="label" tone="heading">
                    {order.code}
                  </AppText>
                  <AppText variant="caption" tone="faint">
                    {formatDateTime(order.createdAt)}
                    {order.customerName ? ` · ${order.customerName}` : ''} · {order.items.length} məhsul
                  </AppText>
                </View>
                <View style={styles.side}>
                  <AppText style={styles.bold}>{formatPrice(order.totalAmount)}</AppText>
                  <StatusBadge tone={order.isDemo ? 'neutral' : STATUS[order.status]?.tone}>
                    {order.isDemo ? 'Sınaq' : (STATUS[order.status]?.label ?? order.status)}
                  </StatusBadge>
                  {order.isDemo ? (
                    <Button size="sm" variant="danger" loading={busyId === order.id} onPress={() => removeDemo(order)}>
                      Sil
                    </Button>
                  ) : order.status === 'Paid' && order.totalAmount > 0 && order.rrn ? (
                    <Button size="sm" variant="danger" loading={busyId === order.id} onPress={() => refund(order)}>
                      Qaytar
                    </Button>
                  ) : null}
                </View>
              </View>
            ))}
          </Card>
        )}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  flex: { flex: 1, gap: 2 },
  side: { alignItems: 'flex-end', gap: spacing.xs },
  bold: { fontFamily: fonts.bold },
});
