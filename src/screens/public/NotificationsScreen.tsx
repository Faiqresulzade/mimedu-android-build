import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { notificationsApi } from '../../api';
import { AppText, Button, Card, StatusBadge } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { formatDateTime } from '../../lib/format';
import { openSitePath } from '../../lib/openLink';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

const ICONS: Record<string, string> = {
  approved: 'check-decagram',
  rejected: 'information-outline',
  removed: 'folder-outline',
  verification: 'shield-check-outline',
  'verification-request': 'shield-check-outline',
  payout: 'cash-multiple',
  message: 'comment-question-outline',
  admin: 'clipboard-text-outline',
};

export function NotificationsScreen() {
  const { app } = useAppTheme();
  const client = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.notifications, queryFn: notificationsApi.list, staleTime: 0 });
  const items = query.data ?? [];
  const hasUnread = items.some(item => !item.isRead);

  // Siyahı əvvəlki vəziyyəti ilə qalır — yeni olanlar bu dəfə seçilsin.
  useEffect(() => {
    if (!hasUnread) return;
    notificationsApi
      .markAllRead()
      .then(() => client.setQueryData(queryKeys.unreadCount, 0))
      .catch(() => undefined);
  }, [hasUnread, client]);

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        isEmpty={items.length === 0}
        emptyTitle="Bildiriş yoxdur"
        emptyText="Materiallarınız və təsdiqiniz haqqında xəbərlər burada görünəcək."
        errorFallback="Bildirişlər yüklənmədi."
      >
        {items.map(item => (
          <Card key={item.id} style={[styles.card, !item.isRead && { borderColor: app.primary }]}>
            <Icon name={ICONS[item.kind] ?? 'bell-outline'} size={22} color={app.primary} />
            <View style={styles.texts}>
              <AppText variant="label" tone="heading">
                {item.title}
              </AppText>
              {!item.isRead ? <StatusBadge tone="info">Yeni</StatusBadge> : null}
              <AppText variant="small">{item.body}</AppText>
              <AppText variant="caption" tone="faint">
                {formatDateTime(item.createdAt)}
              </AppText>
              {item.link?.startsWith('/') ? (
                <Button size="sm" variant="secondary" onPress={() => openSitePath(item.link!)}>
                  {item.kind === 'verification-request' ? 'Təsdiqdən keç' : 'Aç'}
                </Button>
              ) : null}
            </View>
          </Card>
        ))}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg },
  texts: { flex: 1, gap: spacing.sm },
});
