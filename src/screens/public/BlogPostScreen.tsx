import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { blogApi } from '../../api';
import { AppText, StatusBadge } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { formatDate } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { RootStackScreenProps } from '../../navigation/types';

export function BlogPostScreen({ route }: RootStackScreenProps<'BlogPost'>) {
  const { id } = route.params;
  const { app } = useAppTheme();
  const query = useQuery({ queryKey: queryKeys.blogPost(id), queryFn: () => blogApi.get(id) });
  const post = query.data;

  if (!post) {
    return (
      <ScreenScroll>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch} errorFallback="Yazı tapılmadı." />
      </ScreenScroll>
    );
  }

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <View style={styles.meta}>
        <StatusBadge tone="info">{post.tag}</StatusBadge>
        <AppText variant="caption" tone="faint">
          {post.readTime} · {formatDate(post.createdAt)}
        </AppText>
      </View>
      <AppText variant="h1" accessibilityRole="header">
        {post.title}
      </AppText>
      <AppText style={{ color: app.textSecondary }}>{post.excerpt}</AppText>
      {post.body.map((paragraph, index) => (
        <AppText key={index} style={styles.paragraph}>
          {paragraph}
        </AppText>
      ))}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' },
  paragraph: { fontSize: 16, lineHeight: 26 },
});
