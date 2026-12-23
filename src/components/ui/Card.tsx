import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, shadows, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

interface CardProps {
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  /** Daxili boşluq — siyahı kartlarında `false` verib özün idarə edə bilərsən. */
  padded?: boolean;
  children: ReactNode;
}

export function Card({ onPress, accessibilityLabel, style, padded = true, children }: CardProps) {
  const { app } = useAppTheme();
  const base = [
    styles.card,
    { backgroundColor: app.surface, borderColor: app.border },
    padded && styles.padded,
  ];

  if (!onPress) return <View style={[base, style]}>{children}</View>;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        base,
        pressed && [styles.pressed, { borderColor: app.borderHover }],
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1 },
  padded: { padding: spacing.xl },
  pressed: { ...shadows.card },
});
