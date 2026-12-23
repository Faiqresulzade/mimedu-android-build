import React, { type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fonts, HIT_SIZE, radius } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /** MaterialCommunityIcons adı. */
  icon?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  icon,
  onPress,
  accessibilityLabel,
  style,
  children,
}: ButtonProps) {
  const { app } = useAppTheme();

  const variants: Record<
    ButtonVariant,
    { bg: string; border: string; text: string; pressed: string }
  > = {
    primary: {
      bg: app.primary,
      border: app.primary,
      text: app.onPrimary,
      pressed: app.primaryDark,
    },
    secondary: {
      bg: app.surface,
      border: app.border,
      text: app.textSecondary,
      pressed: app.hoverBg,
    },
    ghost: { bg: 'transparent', border: 'transparent', text: app.primary, pressed: app.hoverBg },
    danger: {
      bg: app.surface,
      border: app.dangerBorder,
      text: app.dangerText,
      pressed: app.dangerBg,
    },
  };
  const v = variants[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? (typeof children === 'string' ? children : undefined)
      }
      accessibilityState={{ disabled: inactive, busy: loading }}
      hitSlop={size === 'sm' ? 4 : 0}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        {
          backgroundColor: pressed ? v.pressed : v.bg,
          borderColor: pressed && variant === 'primary' ? v.pressed : v.border,
        },
        fullWidth && styles.fullWidth,
        inactive && styles.disabled,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={v.text} />
        ) : icon ? (
          <Icon name={icon} size={size === 'sm' ? 16 : 18} color={v.text} />
        ) : null}
        {typeof children === 'string' ? (
          <AppText
            style={[styles.label, size === 'sm' && styles.labelSm, { color: v.text }]}
            numberOfLines={1}
          >
            {children}
          </AppText>
        ) : (
          children
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  md: { minHeight: HIT_SIZE, paddingHorizontal: 20, paddingVertical: 10 },
  sm: { minHeight: 36, paddingHorizontal: 14, paddingVertical: 6 },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.55 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  labelSm: { fontSize: 13, lineHeight: 18 },
});
