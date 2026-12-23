import React from 'react';
import { StyleSheet } from 'react-native';
import { AppText } from './AppText';
import { Card } from './Card';

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card style={styles.card}>
      <AppText variant="small" tone="muted">
        {label}
      </AppText>
      <AppText variant="h2" style={styles.value}>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" tone="faint">
          {hint}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 140 },
  value: { marginTop: 6 },
});
