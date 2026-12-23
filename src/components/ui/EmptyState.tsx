import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from './AppText';
import { Card } from './Card';

interface EmptyStateProps {
  title: string;
  text?: string;
  icon?: string;
  action?: ReactNode;
}

export function EmptyState({ title, text, icon = 'inbox-outline', action }: EmptyStateProps) {
  const { app } = useAppTheme();
  return (
    <Card style={styles.card}>
      <View style={[styles.icon, { backgroundColor: app.chipBg }]}>
        <Icon name={icon} size={24} color={app.faint} />
      </View>
      <AppText variant="h3" align="center">
        {title}
      </AppText>
      {text ? (
        <AppText variant="small" tone="muted" align="center" style={styles.text}>
          {text}
        </AppText>
      ) : null}
      {action}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.md, paddingVertical: 40 },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { maxWidth: 320 },
});
