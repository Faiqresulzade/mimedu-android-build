import React from 'react';
import { StyleSheet, View } from 'react-native';
import { QuotaNote } from '../../../components/ksq/QuotaNote';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  StatusBadge,
} from '../../../components/ui';
import { BecomeAuthorPrompt } from '../../../components/BecomeAuthorPrompt';
import { MenuList } from '../../../components/MenuList';
import { QueryState } from '../../../components/QueryState';
import { ScreenScroll } from '../../../components/ScreenScroll';
import { useAuth } from '../../../hooks/useAuth';
import { useKsqTests } from '../../../hooks/useKsqTests';
import { readyVariants, sum } from '../../../lib/ksq';
import { spacing } from '../../../theme';
import type { RootStackScreenProps } from '../../../navigation/types';

/** KSQ cavab kartı yoxlaması — testlər, açar, yoxlama və nəticələrə giriş. */
export function KsqScreen({ navigation }: RootStackScreenProps<'Ksq'>) {
  const { canPublishResources } = useAuth();
  const { query, tests } = useKsqTests();

  if (!canPublishResources) {
    return (
      <ScreenScroll>
        <BecomeAuthorPrompt />
      </ScreenScroll>
    );
  }

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <AppText variant="small" tone="muted">
        Açarı bir dəfə qeyd edin, şagird kartlarının şəklini çəkin — AI
        cavabları oxuyur, bal avtomatik hesablanır. Şəkillər heç yerdə
        saxlanılmır.
      </AppText>

      <QuotaNote feature="card" />

      <MenuList
        items={[
          {
            key: 'key',
            label: 'Yeni test açarı',
            icon: 'key-plus',
            hint: 'Şəkildən, Word faylından və ya əllə',
            onPress: () => navigation.navigate('KsqKey'),
          },
          {
            key: 'results',
            label: 'Nəticələr',
            icon: 'table-large',
            hint: 'Düzəliş, təhlil, Word və Excel',
            onPress: () => navigation.navigate('KsqResults'),
          },
        ]}
      />

      <AppText variant="h3" accessibilityRole="header">
        Testlərim
      </AppText>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        errorFallback="Testlər yüklənmədi."
        skeletonCount={2}
      >
        {tests.length === 0 ? (
          <EmptyState
            icon="key-outline"
            title="Hələ test yoxdur"
            text="Əvvəlcə testi yaradın və ən azı bir variantın bütün cavablarını qeyd edin."
            action={
              <Button onPress={() => navigation.navigate('KsqKey')}>
                Açar yarat
              </Button>
            }
          />
        ) : null}
        {tests.map(test => {
          const ready = readyVariants(test);
          const max = sum(test.closedPoints) + sum(test.openPoints);
          return (
            <Card key={test.id} style={styles.card}>
              <AppText variant="h3">{test.name}</AppText>
              <AppText variant="small" tone="muted">
                {test.closedPoints.length} qapalı + {test.openPoints.length}{' '}
                açıq sual · {max} bal
              </AppText>
              <View style={styles.row}>
                {ready.length > 0 ? (
                  ready.map(v => (
                    <StatusBadge key={v} tone="free">
                      {`${v} variantı hazır`}
                    </StatusBadge>
                  ))
                ) : (
                  <StatusBadge tone="danger">Açar tamamlanmayıb</StatusBadge>
                )}
              </View>
              <View style={styles.row}>
                <Button
                  icon="camera"
                  disabled={ready.length === 0}
                  onPress={() =>
                    navigation.navigate('KsqCheck', { testId: test.id })
                  }
                >
                  Kartları yoxla
                </Button>
                <Button
                  variant="secondary"
                  icon="pencil"
                  onPress={() =>
                    navigation.navigate('KsqKey', { testId: test.id })
                  }
                >
                  Açar
                </Button>
                <Button
                  variant="ghost"
                  onPress={() =>
                    navigation.navigate('KsqResults', { testId: test.id })
                  }
                >
                  Nəticələr
                </Button>
              </View>
            </Card>
          );
        })}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
