import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, ErrorNote, ListSkeleton } from './ui';
import { apiErrorMessage } from '../hooks/useApiError';
import { spacing } from '../theme';

interface QueryStateProps {
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  /** Məlumat gəlib, amma boşdursa göstərilir. */
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyText?: string;
  emptyAction?: ReactNode;
  errorFallback?: string;
  skeletonCount?: number;
  /** Uğurlu vəziyyətdə render olunur. */
  children?: ReactNode;
}

/** Hər siyahı/detal ekranı üçün eyni yüklənmə → xəta → boş → məzmun ardıcıllığı. */
export function QueryState({
  isLoading,
  error,
  onRetry,
  isEmpty = false,
  emptyTitle = 'Hələ heç nə yoxdur',
  emptyText,
  emptyAction,
  errorFallback = 'Məlumat yüklənmədi.',
  skeletonCount = 3,
  children,
}: QueryStateProps) {
  if (isLoading) return <ListSkeleton count={skeletonCount} />;
  if (error) {
    return (
      <View style={styles.error}>
        <ErrorNote message={apiErrorMessage(error, errorFallback)} onRetry={onRetry} />
      </View>
    );
  }
  if (isEmpty) return <EmptyState title={emptyTitle} text={emptyText} action={emptyAction} />;
  return <>{children}</>;
}

const styles = StyleSheet.create({
  error: { gap: spacing.md },
});
