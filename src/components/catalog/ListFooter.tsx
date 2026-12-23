import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

/** Infinite scroll-da növbəti səhifə yüklənərkən siyahının altında. */
export function ListFooter({ loading }: { loading: boolean }) {
  const { app } = useAppTheme();
  if (!loading) return null;
  return (
    <View style={styles.footer} accessibilityLabel="Daha çox yüklənir">
      <ActivityIndicator color={app.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingVertical: spacing.xl },
});
