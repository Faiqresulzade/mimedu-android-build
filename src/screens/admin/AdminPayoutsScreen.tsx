import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Clipboard from '@react-native-clipboard/clipboard';
import { payoutsApi } from '../../api';
import { AppText, Button, Card, Input, StatusBadge, type StatusTone } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { InfoRows } from '../../components/InfoRows';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { formatDateTime, formatPrice } from '../../lib/format';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { AdminPayout, PayoutStatus } from '../../types';

const KEY = ['admin', 'payouts'];
const STATUS: Record<PayoutStatus, { label: string; tone: StatusTone }> = {
  Requested: { label: 'Gözləyir', tone: 'paid' },
  Paid: { label: 'Köçürülüb', tone: 'free' },
  Rejected: { label: 'Rədd edilib', tone: 'danger' },
};

/**
 * Müəllif ödəniş tələbləri. Admin bank tətbiqində IBAN-a köçürmə edir, sonra burada "Köçürüldü"
 * qeyd edir (və ya səbəb yazıb rədd edir — məbləğ müəllimin balansına qayıdır).
 */
export function AdminPayoutsScreen() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: payoutsApi.adminList });
  const [active, setActive] = useState<{ id: string; approve: boolean } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function process() {
    if (!active) return;
    setBusy(true);
    try {
      const updated = await payoutsApi.adminProcess(active.id, active.approve, note.trim() || undefined);
      client.setQueryData<AdminPayout[]>(KEY, list => list?.map(item => (item.id === updated.id ? updated : item)));
      toast(active.approve ? 'Köçürüldü kimi qeyd edildi.' : 'Tələb rədd edildi.', 'success');
      setActive(null);
    } catch (err) {
      toast(apiErrorMessage(err, 'Əməliyyat alınmadı.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  const start = (id: string, approve: boolean) => {
    setNote('');
    setActive({ id, approve });
  };

  return (
    <FormScreen>
      <AppText variant="small" tone="muted">
        Tələbi bank köçürməsi ilə 5 iş günü ərzində icra edin, sonra «Köçürüldü» qeyd edin.
      </AppText>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        isEmpty={query.data?.length === 0}
        emptyTitle="Ödəniş tələbi yoxdur"
        errorFallback="Tələblər yüklənmədi."
      >
        {(query.data ?? []).map(payout => (
          <Card key={payout.id} style={styles.card}>
            <StatusBadge tone={STATUS[payout.status].tone}>{STATUS[payout.status].label}</StatusBadge>
            <AppText variant="h2">{formatPrice(payout.amount)}</AppText>
            <AppText variant="small">
              {payout.userName} · {payout.userEmail}
            </AppText>
            <InfoRows
              rows={[
                ['IBAN', payout.iban.replace(/(.{4})/g, '$1 ').trim()],
                ['Hesab sahibi', payout.accountHolder],
                ['FİN', payout.fin],
                ['Tarix', formatDateTime(payout.createdAt)],
                ...(payout.adminNote ? [['Qeyd', payout.adminNote] as [string, string]] : []),
              ]}
            />
            <Button
              size="sm"
              variant="ghost"
              icon="content-copy"
              onPress={() => {
                Clipboard.setString(payout.iban);
                toast('IBAN kopyalandı.');
              }}
            >
              IBAN-ı kopyala
            </Button>
            {payout.status !== 'Requested' ? null : active?.id === payout.id ? (
              <>
                <Input
                  label={active.approve ? 'Köçürmənin referansı (istəyə bağlı)' : 'Rədd səbəbi (müəllim görəcək)'}
                  value={note}
                  onChangeText={setNote}
                />
                <View style={styles.row}>
                  <Button
                    size="sm"
                    variant={active.approve ? 'primary' : 'danger'}
                    loading={busy}
                    disabled={!active.approve && !note.trim()}
                    onPress={process}
                  >
                    {active.approve ? 'Köçürüldüyünü təsdiqlə' : 'Rədd et'}
                  </Button>
                  <Button size="sm" variant="ghost" onPress={() => setActive(null)}>
                    İmtina
                  </Button>
                </View>
              </>
            ) : (
              <View style={styles.row}>
                <Button size="sm" onPress={() => start(payout.id, true)}>
                  Köçürüldü
                </Button>
                <Button size="sm" variant="danger" onPress={() => start(payout.id, false)}>
                  Rədd et
                </Button>
              </View>
            )}
          </Card>
        ))}
      </QueryState>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
