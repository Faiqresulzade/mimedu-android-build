import React, { useCallback } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { certificatesApi } from '../../api';
import { AppText, Button, Card } from '../../components/ui';
import { CertificateDownloadButtons } from '../../components/CertificateDownloadButtons';
import { QueryState } from '../../components/QueryState';
import { formatDate } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Certificate } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function MyCertificatesScreen({ navigation }: RootStackScreenProps<'MyCertificates'>) {
  const { app } = useAppTheme();
  const query = useQuery({ queryKey: queryKeys.myCertificates, queryFn: certificatesApi.mine });

  const renderItem = useCallback(
    ({ item }: { item: Certificate }) => (
      <Card style={styles.card}>
        <AppText variant="h3" selectable>
          {item.code}
        </AppText>
        <AppText>{item.holderName}</AppText>
        <AppText variant="small" tone="muted">
          {item.description}
        </AppText>
        <AppText variant="caption" tone="faint">
          Verilib: {formatDate(item.issuedAt)}
        </AppText>
        <View style={[styles.footer, { borderTopColor: app.borderLight }]}>
          <CertificateDownloadButtons code={item.code} showCopy={false} />
          <Button
            variant="ghost"
            size="sm"
            icon="shield-check-outline"
            onPress={() => navigation.navigate('CertificateVerify', { code: item.code })}
          >
            Doğrula
          </Button>
        </View>
      </Card>
    ),
    [app, navigation],
  );

  return (
    <FlatList
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
      data={query.data ?? []}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListEmptyComponent={
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          isEmpty
          emptyTitle="Hələ sertifikatınız yoxdur"
          emptyText="Təlimi tamamladıqda və ya imtahandan keçid balı topladıqda sertifikat avtomatik verilir."
          errorFallback="Sertifikatlar yüklənmədi."
        />
      }
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} colors={[app.primary]} />}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { gap: spacing.xs },
  footer: { borderTopWidth: 1, paddingTop: spacing.md, marginTop: spacing.sm, gap: spacing.sm },
  separator: { height: spacing.md },
});
