import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fonts, HIT_SIZE, palette } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';
import { strings } from '../lib/strings';
import { AppText } from './ui';
import { useCart } from '../hooks/useCart';

/** Header-dəki səbət ikonu — say serverdəki səbətdən (react-query keşi). */
export function CartButton() {
  const { count } = useCart();
  const navigation = useNavigation();
  const { app } = useAppTheme();
  const label = count > 0 ? `${strings.common.cart}, ${count} məhsul` : strings.common.cart;

  return (
    <Pressable
      onPress={() => navigation.navigate('Cart')}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.button}
      hitSlop={4}
    >
      <Icon name="cart-outline" size={24} color={app.heading} />
      {count > 0 ? (
        <View style={styles.badge}>
          <AppText style={styles.badgeText} maxFontSizeMultiplier={1.2}>
            {count > 99 ? '99+' : String(count)}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: HIT_SIZE, height: HIT_SIZE, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: palette.paid.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: palette.white },
});
