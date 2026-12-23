import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, StatusBadge } from './ui';
import { CertificateDownloadButtons } from './CertificateDownloadButtons';
import { formatDate } from '../lib/format';
import { spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';
import type { CertificateVerifyResult } from '../types';

export function CertificateResult({ result }: { result: CertificateVerifyResult }) {
  const { app } = useAppTheme();

  if (!result.isValid) {
    return (
      <Card style={styles.card}>
        <StatusBadge tone="danger">Sertifikat tapılmadı</StatusBadge>
        <AppText variant="small">
          Bu kodla sertifikat tapılmadı. Kodu sertifikatın aşağı sağ küncündən yoxlayın.
        </AppText>
      </Card>
    );
  }

  return (
    <Card style={styles.card} accessibilityLabel={`Sertifikat etibarlıdır. ${result.holderName ?? ''}`}>
      <StatusBadge tone="free">Sertifikat etibarlıdır ✓</StatusBadge>
      <AppText variant="h2">{result.holderName}</AppText>
      <AppText variant="small">{result.description}</AppText>
      {result.issuedAt ? (
        <AppText variant="caption" tone="faint">
          Verilib: {formatDate(result.issuedAt)} · Kod: {result.code}
        </AppText>
      ) : null}
      <View style={[styles.footer, { borderTopColor: app.borderLight }]}>
        <CertificateDownloadButtons code={result.code} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  footer: { borderTopWidth: 1, paddingTop: spacing.md, marginTop: spacing.xs },
});
