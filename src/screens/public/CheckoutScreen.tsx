import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StackActions } from '@react-navigation/native';
import HapticFeedback from 'react-native-haptic-feedback';
import { AppText, Button, Card, ErrorNote } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { Notice } from '../../components/Notice';
import { useCart } from '../../hooks/useCart';
import { apiErrorMessage } from '../../hooks/useApiError';
import { formatPrice } from '../../lib/format';
import { IN_APP_PURCHASES_ENABLED } from '../../lib/payment';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

/** Səbətin təsdiqi. Tətbiqdə yalnız pulsuz məhsullar əldə edilir — kart məlumatı soruşulmur. */
export function CheckoutScreen({
  navigation,
}: RootStackScreenProps<'Checkout'>) {
  const { items, total, checkout } = useCart();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Satış söndürülübsə yalnız 0 ₼ səbəti tamamlanır (CartScreen də bunu bloklayır).
  const blocked = !IN_APP_PURCHASES_ENABLED && total > 0;

  async function submit() {
    if (blocked) return;
    setError(null);
    setSubmitting(true);
    try {
      const order = await checkout.mutateAsync();
      HapticFeedback.trigger('notificationSuccess');
      toast(
        `Hesabınıza əlavə edildi. Sifariş ${order.code}`,
        'success',
      );
      navigation.dispatch(StackActions.popToTop());
      navigation.navigate('Orders');
    } catch (err) {
      setError(
        apiErrorMessage(err, 'Tamamlamaq alınmadı.'),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormScreen>
      <Card style={styles.card}>
        <View style={styles.row}>
          <AppText tone="muted">{items.length} məhsul</AppText>
          <AppText variant="h2">{formatPrice(total)}</AppText>
        </View>
      </Card>

      <Card style={styles.card}>
        <AppText variant="h3">Təsdiq</AppText>
        {blocked ? (
          <Notice text="Səbətdəki ödənişli məhsullar hazırda tətbiqdə əldə edilə bilməz. Davam etmək üçün onları səbətdən silin." />
        ) : (
          <AppText tone="muted">
            Pulsuz məhsullar dərhal hesabınıza əlavə olunacaq.
          </AppText>
        )}

        <ErrorNote message={error} />

        <Button
          fullWidth
          icon="check"
          loading={submitting}
          disabled={items.length === 0 || blocked}
          onPress={submit}
        >
          {submitting ? 'Tamamlanır…' : 'Tamamla'}
        </Button>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
