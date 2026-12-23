import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  StatusBadge,
} from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { useCart } from '../../hooks/useCart';
import { apiErrorMessage } from '../../hooks/useApiError';
import { Notice } from '../../components/Notice';
import { formatPrice } from '../../lib/format';
import { IN_APP_PURCHASES_ENABLED } from '../../lib/payment';
import { toast } from '../../lib/toast';
import { layout, spacing } from '../../theme';
import { useAuth } from '../../hooks/useAuth';
import { useAppTheme } from '../../theme/useAppTheme';
import type { ItemType } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export const itemTypeLabels: Record<ItemType, string> = {
  Training: 'Təlim',
  Exam: 'Sınaq',
  Resource: 'Resurs',
  Folder: 'Qovluq',
};

export function CartScreen({ navigation }: RootStackScreenProps<'Cart'>) {
  const { isPupil } = useAuth();
  const { app } = useAppTheme();
  const { query, items, total, remove } = useCart();
  const [removingId, setRemovingId] = useState<string | null>(null);
  // Satış söndürülübsə yalnız pulsuz səbət tamamlanır (veb-dən qalmış ödənişli məhsullar silinməlidir).
  const blocked = !IN_APP_PURCHASES_ENABLED && total > 0;

  async function handleRemove(cartItemId: string) {
    setRemovingId(cartItemId);
    try {
      await remove.mutateAsync(cartItemId);
      toast('Səbətdən silindi.');
    } catch (error) {
      toast(apiErrorMessage(error, 'Silmək alınmadı.'), 'error');
    } finally {
      setRemovingId(null);
    }
  }

  const refreshControl = (
    <RefreshControl
      refreshing={query.isRefetching}
      onRefresh={query.refetch}
      colors={[app.primary]}
    />
  );

  if (!query.data) {
    return (
      <ScrollView
        style={{ backgroundColor: app.background }}
        contentContainerStyle={styles.content}
        refreshControl={refreshControl}
      >
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="Səbət yüklənmədi."
          skeletonCount={2}
        />
      </ScrollView>
    );
  }

  if (items.length === 0) {
    return (
      <ScrollView
        style={{ backgroundColor: app.background }}
        contentContainerStyle={styles.content}
        refreshControl={refreshControl}
      >
        <EmptyState
          title="Səbətiniz boşdur"
          text={
            IN_APP_PURCHASES_ENABLED
              ? 'Təlim və ya ödənişli resurs əlavə edib ödənişə keçə bilərsiniz.'
              : 'Pulsuz təlim, sınaq və ya resurs əlavə edib qeydiyyatı tamamlaya bilərsiniz.'
          }
          icon="cart-outline"
          action={
            isPupil ? (
              <Button size="sm" onPress={() => navigation.navigate('Main', { screen: 'PupilExams' })}>
                Sınaqlara bax
              </Button>
            ) : (
            <View style={styles.row}>
              <Button
                size="sm"
                onPress={() =>
                  navigation.navigate('Main', { screen: 'Trainings' })
                }
              >
                Təlimlərə bax
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() =>
                  navigation.navigate('Main', { screen: 'Resources' })
                }
              >
                Resurs Bankı
              </Button>
            </View>
            )
          }
        />
      </ScrollView>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: app.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={refreshControl}
      >
        {blocked ? (
          <Notice text="Səbətdəki ödənişli məhsullar hazırda tətbiqdə əldə edilə bilməz. Davam etmək üçün onları səbətdən silin." />
        ) : null}
        <Card padded={false}>
          {items.map((item, index) => (
            <View
              key={item.id}
              style={[
                styles.item,
                index > 0 && [
                  layout.dividerTop,
                  { borderTopColor: app.borderLight },
                ],
              ]}
            >
              <View style={styles.flex}>
                <StatusBadge tone="neutral">
                  {itemTypeLabels[item.itemType]}
                </StatusBadge>
                <AppText variant="label" tone="heading" style={styles.name}>
                  {item.name}
                </AppText>
                <AppText variant="h3">{formatPrice(item.price)}</AppText>
              </View>
              <Button
                variant="danger"
                size="sm"
                icon="trash-can-outline"
                loading={removingId === item.id}
                accessibilityLabel={`${item.name} — səbətdən sil`}
                onPress={() => handleRemove(item.id)}
              >
                Sil
              </Button>
            </View>
          ))}
        </Card>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: app.surface, borderTopColor: app.border },
        ]}
      >
        <View style={styles.flex}>
          <AppText variant="small" tone="muted">
            Ümumi məbləğ
          </AppText>
          <AppText variant="h2">{formatPrice(total)}</AppText>
        </View>
        <Button
          icon={IN_APP_PURCHASES_ENABLED ? 'credit-card-outline' : 'check'}
          disabled={blocked}
          onPress={() => navigation.navigate('Checkout')}
        >
          {IN_APP_PURCHASES_ENABLED ? 'Ödənişə keç' : 'Davam et'}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: spacing.xs },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  name: { marginTop: spacing.xs },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderTopWidth: 1,
  },
});
