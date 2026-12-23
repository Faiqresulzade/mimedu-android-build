import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { certificatesApi } from '../api';
import { Button, Input } from './ui';
import { CertificateResult } from './CertificateResult';
import { Notice } from './Notice';
import { apiErrorMessage } from '../hooks/useApiError';
import { spacing } from '../theme';
import type { CertificateVerifyResult } from '../types';

type CheckState =
  | { kind: 'idle' }
  | { kind: 'neutral'; text: string }
  | { kind: 'done'; result: CertificateVerifyResult };

interface CertificateCheckProps {
  /** Deep link / QR-dan gələn kod — dərhal yoxlanılır. */
  initialCode?: string;
  /** QR skan düyməsi (verilsə göstərilir). */
  onScanQr?: () => void;
}

/** Sertifikat kodu ilə yoxlama — publik endpoint, hesab lazım deyil. */
export function CertificateCheck({ initialCode, onScanQr }: CertificateCheckProps) {
  const [code, setCode] = useState(initialCode ?? '');
  const [state, setState] = useState<CheckState>({ kind: 'idle' });
  const [loading, setLoading] = useState(false);

  async function check(value: string) {
    const trimmed = value.trim();
    if (!trimmed) {
      setState({ kind: 'neutral', text: 'Sertifikat kodunu daxil edin.' });
      return;
    }
    setLoading(true);
    try {
      const result = await certificatesApi.verify(trimmed);
      setState({ kind: 'done', result });
    } catch (error) {
      setState({ kind: 'neutral', text: apiErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      check(initialCode);
    }
  }, [initialCode]);

  return (
    <View style={styles.wrap}>
      <Input
        value={code}
        onChangeText={setCode}
        placeholder="MIM-2026-4417"
        accessibilityLabel="Sertifikat kodu"
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={() => check(code)}
      />
      <View style={styles.actions}>
        <Button loading={loading} icon="magnify" onPress={() => check(code)}>
          {loading ? 'Yoxlanılır…' : 'Yoxla'}
        </Button>
        {onScanQr ? (
          <Button variant="secondary" icon="qrcode-scan" onPress={onScanQr}>
            QR skan et
          </Button>
        ) : null}
      </View>

      {state.kind === 'neutral' ? <Notice text={state.text} /> : null}
      {state.kind === 'done' ? <CertificateResult result={state.result} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
