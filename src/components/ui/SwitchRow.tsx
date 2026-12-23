import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Switch } from 'react-native-paper';
import { fonts, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from './AppText';

interface SwitchRowProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  hint?: string;
}

/** Veb-dəki checkbox qutusu ("Ödənişli resurs") — mobil switch kimi. */
export function SwitchRow({ label, value, onChange, disabled, hint }: SwitchRowProps) {
  const { app } = useAppTheme();
  return (
    <View style={[styles.box, { backgroundColor: app.chipBg }]}>
      <Pressable
        onPress={() => !disabled && onChange(!value)}
        accessibilityRole="switch"
        accessibilityState={{ checked: value, disabled }}
        accessibilityLabel={label}
        style={styles.row}
      >
        <AppText style={[styles.label, { color: disabled ? app.faint : app.textSecondary }]}>{label}</AppText>
        <Switch value={value} onValueChange={onChange} disabled={disabled} color={app.primary} />
      </Pressable>
      {hint ? (
        <AppText variant="caption" tone="faint">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  label: { fontFamily: fonts.semibold, fontSize: 14, flex: 1 },
});
