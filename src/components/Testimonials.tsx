import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card } from './ui';
import { testimonials } from '../lib/testimonials';
import { spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

export function Testimonials() {
  const { app } = useAppTheme();
  return (
    <View style={styles.section}>
      <AppText variant="h2" accessibilityRole="header">
        Müəllimlər nə deyir?
      </AppText>
      <AppText variant="small" tone="muted">
        Təlimlərimizdə iştirak etmiş müəllimlərin öz sözləri.
      </AppText>
      {testimonials.map(item => (
        <Card key={item.text} style={styles.card}>
          <AppText>“{item.text}”</AppText>
          <View style={[styles.author, { borderTopColor: app.borderLight }]}>
            <AppText variant="label" tone="heading">
              {item.author}
            </AppText>
            <AppText variant="caption" tone="muted">
              {item.note}
            </AppText>
          </View>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  card: { gap: spacing.lg },
  author: { borderTopWidth: 1, paddingTop: spacing.md, gap: 2 },
});
