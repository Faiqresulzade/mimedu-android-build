import React, { useCallback, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

interface ScreenScrollProps {
  children: ReactNode;
  /** Verilsə pull-to-refresh aktiv olur. */
  onRefresh?: () => Promise<unknown>;
  contentStyle?: StyleProp<ViewStyle>;
}

/** Detal ekranları üçün standart scroll qabı: fon, boşluqlar, pull-to-refresh. */
export function ScreenScroll({ children, onRefresh, contentStyle }: ScreenScrollProps) {
  const { app } = useAppTheme();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  return (
    <ScrollView
      style={{ backgroundColor: app.background }}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[app.primary]}
            tintColor={app.primary}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
});
