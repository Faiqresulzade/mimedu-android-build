import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';
import { strings } from '../lib/strings';
import { EmptyState } from './ui';

/** Hələ hazırlanmamış ekranlar üçün müvəqqəti görünüş (1-ci mərhələ skeleti). */
export function PlaceholderScreen({ title }: { title: string }) {
  const { app } = useAppTheme();
  return (
    <ScrollView
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
    >
      <EmptyState title={title} text={strings.common.comingSoon} icon="hammer-wrench" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
});
