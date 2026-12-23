import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './ui';
import { fonts, spacing } from '../theme';

/** Detal kartlarındakı "Müddət — 3 həftə" tipli açar/dəyər sətirləri. */
export function InfoRows({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <View style={styles.list}>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
          <AppText variant="small" tone="muted">
            {label}
          </AppText>
          <AppText variant="small" style={styles.value}>
            {value}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  value: { fontFamily: fonts.medium, flexShrink: 1, textAlign: 'right' },
});
