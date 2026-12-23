import React from 'react';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import { AppText } from '../ui';
import { PURCHASE_UNAVAILABLE_TEXT } from '../../lib/payment';

/** Kartlarda "Səbətə əlavə et" düyməsinin yerinə (tətbiqdaxili satış söndürüləndə). */
export function PurchaseUnavailable({ style }: { style?: StyleProp<TextStyle> }) {
  return (
    <AppText variant="caption" tone="muted" style={[styles.text, style]}>
      {PURCHASE_UNAVAILABLE_TEXT}
    </AppText>
  );
}

const styles = StyleSheet.create({
  text: { textAlign: 'center', paddingVertical: 8 },
});
