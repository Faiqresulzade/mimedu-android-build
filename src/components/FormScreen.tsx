import React, { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

/** Klaviatura açılanda sahələr gizlənməsin deyə formlar üçün ümumi qab. */
export function FormScreen({ children }: { children: ReactNode }) {
  const { app } = useAppTheme();
  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: app.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
});
