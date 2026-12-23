import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { payoutsApi } from '../../api';
import { AppText, Button, Card, ErrorNote, Input, StatCard, StatusBadge, type StatusTone } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { formatDate, formatNumber, formatPrice } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { layout, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { PayoutStatus } from '../../types';

const PAYOUT_STATUS: Record<PayoutStatus, { label: string; tone: StatusTone }> = {
  Requested: { label: 'Gözləyir', tone: 'paid' },
  Paid: { label: 'Köçürülüb', tone: 'free' },
  Rejected: { label: 'Rədd edilib', tone: 'danger' },
};

/** AZ IBAN: AZ + 2 rəqəm + 4 hərf + 20 simvol (boşluqsuz 28). */
const normalizeIban = (value: string) => value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();

/**
 * Müəllif qazancı — yalnız ödənilmiş satışlardan (server hesablayır). Pul bank köçürməsi ilə
 * çıxarılır: kart nömrəsi toplanmır, yalnız IBAN, hesab sahibinin adı və FİN.
 */
export function TeacherEarningsScreen() {
  const { app } = useAppTheme();
  const client = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.earnings, queryFn: payoutsApi.mine, staleTime: 0 });
  const earnings = query.data;

  const [iban, setIban] = useState('');
  const [holder, setHolder] = useState('');
  const [fin, setFin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function requestPayout() {
    setError(null);
    if (!/^AZ[0-9]{2}[A-Z]{4}[A-Z0-9]{20}$/.test(normalizeIban(iban))) {
      return setError('IBAN düzgün deyil (AZ ilə başlayan 28 simvol).');
    }
    if (holder.trim().length < 3) return setError('Hesab sahibinin adını bankdakı kimi yazın.');
    if (!/^[A-Za-z0-9]{7}$/.test(fin.trim())) return setError('FİN kod 7 simvol olmalıdır.');

    setSubmitting(true);
    try {
      await payoutsApi.request({
        iban: normalizeIban(iban),
        accountHolder: holder.trim(),
        fin: fin.trim().toUpperCase(),
      });
      toast('Ödəniş tələbi göndərildi.', 'success');
      setIban('');
      setFin('');
      client.invalidateQueries({ queryKey: queryKeys.earnings });
    } catch (err) {
      setError(apiErrorMessage(err, 'Tələb göndərilmədi.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (!earnings) {
    return (
      <FormScreen>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="Məlumat yüklənmədi."
        />
      </FormScreen>
    );
  }

  const canRequest = earnings.available >= earnings.minimumPayout && earnings.pendingPayout === 0;
  const divider = (index: number) => index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }];

  return (
    <FormScreen>
      <AppText variant="small" tone="muted">
        Yalnız ödənişi təsdiqlənmiş satışlar hesablanır. Hər satışın qiymətinin 80%-i məbləğində haqq sizə hesablanır;
        ondan qanunvericiliyə uyğun vergi və sosial ayırmalar tutulur. Geri qaytarılan sifariş balansdan çıxılır.
      </AppText>
      <View style={styles.stats}>
        <StatCard label="Ümumi satış" value={formatPrice(earnings.gross)} />
        <StatCard label="Sizə hesablanan" value={formatPrice(earnings.net)} hint="80%, vergidən əvvəl" />
      </View>
      <StatCard
        label="Çıxarıla bilən balans"
        value={formatPrice(earnings.available)}
        hint={
          earnings.pendingPayout > 0
            ? `${formatPrice(earnings.pendingPayout)} tələb icrada`
            : `Köçürülüb: ${formatPrice(earnings.paidOut)}`
        }
      />

      {earnings.items.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="h3">Material üzrə bölgü</AppText>
          <Card padded={false}>
            {earnings.items.map((item, index) => (
              <View key={`${item.itemType}-${item.itemId}`} style={[styles.row, divider(index)]}>
                <View style={styles.flex}>
                  <AppText variant="label" tone="heading">
                    {item.name}
                  </AppText>
                  <AppText variant="small" tone="muted">
                    {formatNumber(item.unitsSold)} satış · {formatPrice(item.gross)}
                  </AppText>
                </View>
                <AppText variant="label" tone="heading">
                  {formatPrice(item.net)}
                </AppText>
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      <Card style={styles.form}>
        <AppText variant="h3">Ödəniş tələbi</AppText>
        <AppText variant="small" tone="muted">
          Bütün balans bank hesabınıza (IBAN) köçürülür. Minimum {formatPrice(earnings.minimumPayout)}. Tələb 5 iş günü
          ərzində icra olunur. Kart nömrəsi tələb olunmur.
        </AppText>
        {canRequest ? (
          <>
            <Input
              label="IBAN"
              value={iban}
              onChangeText={setIban}
              placeholder="AZ21 NABZ 0000 0000 1370 1000 1944"
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
            />
            <Input label="Hesab sahibi (bankdakı kimi)" value={holder} onChangeText={setHolder} autoCapitalize="words" />
            <Input
              label="FİN kod"
              value={fin}
              maxLength={7}
              onChangeText={setFin}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              hint="Şəxsiyyət vəsiqəsindəki 7 simvollu kod (vergi uçotu üçün)."
            />
            <ErrorNote message={error} />
            <Button loading={submitting} onPress={requestPayout}>
              {submitting ? 'Göndərilir…' : 'Tələb göndər'}
            </Button>
          </>
        ) : (
          <AppText variant="small" tone="muted">
            {earnings.pendingPayout > 0
              ? 'Əvvəlki tələbiniz icra olunduqdan sonra yenisini göndərə bilərsiniz.'
              : `Balans ${formatPrice(earnings.minimumPayout)}-dən azdır.`}
          </AppText>
        )}
      </Card>

      {earnings.payouts.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="h3">Tələblər</AppText>
          <Card padded={false}>
            {earnings.payouts.map((payout, index) => (
              <View key={payout.id} style={[styles.row, divider(index)]}>
                <View style={styles.flex}>
                  <AppText variant="label" tone="heading">
                    {formatPrice(payout.amount)} · {payout.ibanMasked}
                  </AppText>
                  <AppText variant="small" tone="muted">
                    {formatDate(payout.createdAt)}
                    {payout.adminNote ? ` · ${payout.adminNote}` : ''}
                  </AppText>
                </View>
                <StatusBadge tone={PAYOUT_STATUS[payout.status].tone}>{PAYOUT_STATUS[payout.status].label}</StatusBadge>
              </View>
            ))}
          </Card>
        </View>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: spacing.md },
  section: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  flex: { flex: 1, gap: 2 },
  form: { gap: spacing.lg },
});
