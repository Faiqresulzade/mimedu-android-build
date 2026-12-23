import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { fonts, HIT_SIZE, radius } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from './AppText';

interface ChipProps {
  active?: boolean;
  onPress?: () => void;
  children: string;
}

export function Chip({ active = false, onPress, children }: ChipProps) {
  const { app } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active
          ? { backgroundColor: app.primary, borderColor: app.primary }
          : { backgroundColor: pressed ? app.hoverBg : app.surface, borderColor: app.border },
      ]}
    >
      <AppText style={[styles.text, { color: active ? app.onPrimary : app.textSecondary }]}>
        {children}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: HIT_SIZE,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  text: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
});
