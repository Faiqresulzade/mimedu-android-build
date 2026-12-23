import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { AppText, Button, Card, ErrorNote, Input, ProgressBar, Select, StatCard, StatusBadge } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { InfoRows } from '../../components/InfoRows';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { formatDateTime, formatNumber } from '../../lib/format';
import { toast } from '../../lib/toast';
import { layout, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { AiLimits, AiUsageSummary } from '../../types';

const KEY = ['admin', 'ai-usage'];
/** Təxmini məzənnə — xərc əsasən dollarla göstərilir, manat yalnız təsəvvür üçündür. */
const USD_TO_AZN = 1.7;
const PERIOD_LABEL: Record<string, string> = { today: 'Bu gün', week: 'Bu həftə', month: 'Bu ay' };

const FIELDS: { key: Exclude<keyof AiLimits, 'monthlyBudgetUsd'>; label: string; hint: string }[] = [
  { key: 'cardsPerMonth', label: 'Kart oxuma', hint: 'ayda, hər müəllimə' },
  { key: 'openGradeTotal', label: 'Açıq sual yoxlaması', hint: 'cəmi, hər müəllimə' },
  { key: 'solveTotal', label: 'Sual vərəqindən açar', hint: 'cəmi, hər müəllimə' },
  { key: 'keyExtractPerMonth', label: 'Açarı fayldan oxuma', hint: 'ayda, hər müəllimə' },
  { key: 'criteriaPerMonth', label: 'Meyarı şəkildən oxuma', hint: 'ayda, hər müəllimə' },
  { key: 'standardsPerMonth', label: 'Standartları oxuma', hint: 'ayda, hər müəllimə' },
  { key: 'examImportPerMonth', label: 'Sınağı fayldan oxuma', hint: 'ayda, hər müəllimə' },
  { key: 'globalDailyRequests', label: 'Bütün sayt', hint: 'gündə, hamı birlikdə' },
];

const GRANT_FEATURES = [
  { value: 'openGrade', label: 'Açıq sual yoxlaması — daimi' },
  { value: 'solve', label: 'Sual vərəqindən açar — daimi' },
  { value: 'card', label: 'Kart oxuma — yalnız bu ay' },
  { value: 'keyExtract', label: 'Açarı fayldan oxuma — yalnız bu ay' },
  { value: 'criteria', label: 'Meyarı şəkildən oxuma — yalnız bu ay' },
  { value: 'standards', label: 'Standartları oxuma — yalnız bu ay' },
  { value: 'examImport', label: 'Sınağı fayldan oxuma — yalnız bu ay' },
];

function usd(value: number) {
  if (value === 0) return '$0';
  return value < 0.01 ? `$${value.toFixed(4)}` : `$${value.toFixed(2)}`;
}

/** AI xərci: bu gün / həftə / ay, müəllimlər üzrə istifadə, limitlər və müəllimə əlavə limit. */
export function AdminAiUsageScreen() {
  const { app } = useAppTheme();
  const client = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: adminApi.aiUsage, staleTime: 0 });
  const data = query.data;
  const [email, setEmail] = useState('');

  if (!data) {
    return (
      <FormScreen>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="AI xərci yüklənmədi."
        />
      </FormScreen>
    );
  }

  const { limits } = data;
  const monthSpent = data.totals.find(t => t.period === 'month')?.costUsd ?? 0;
  const divider = (index: number) => index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }];

  return (
    <FormScreen>
      <AppText variant="small" tone="muted">
        Model: {data.model} (OpenRouter)
      </AppText>
      {data.budgetPausedThisMonth ? (
        <Notice
          tone="danger"
          title={`Aylıq xərc həddi (${usd(limits.monthlyBudgetUsd)}) doldu`}
          text="AI gələn ayın 1-nə qədər hamı üçün dayanıb. Davam etməsi üçün aşağıda həddi artırın."
        />
      ) : null}
      {data.globalPausedToday ? (
        <Notice
          tone="danger"
          title={`Gündəlik AI limiti (${limits.globalDailyRequests} sorğu) doldu`}
          text="AI funksiyaları sabaha qədər hamı üçün dayandırılıb; müəllimlər cavabları əllə qeyd edə bilirlər."
        />
      ) : null}

      {data.totals.map(t => (
        <StatCard
          key={t.period}
          label={PERIOD_LABEL[t.period] ?? t.period}
          value={`${usd(t.costUsd)} (~${(t.costUsd * USD_TO_AZN).toFixed(2)} ₼)`}
          hint={`${formatNumber(t.requests)} sorğu${t.failed ? ` (${t.failed} uğursuz)` : ''}`}
        />
      ))}
      <Card style={styles.card}>
        <AppText variant="small">
          Bu ayın xərci: {usd(monthSpent)} / {usd(limits.monthlyBudgetUsd)}
        </AppText>
        <ProgressBar value={Math.min(100, (monthSpent / limits.monthlyBudgetUsd) * 100)} />
        <AppText variant="small" tone="muted">
          Bu gün: {data.todayRequests} / {limits.globalDailyRequests} sorğu
        </AppText>
      </Card>

      <LimitsForm limits={limits} onSaved={summary => client.setQueryData(KEY, summary)} />
      <GrantForm email={email} setEmail={setEmail} />

      <Card style={styles.card}>
        <AppText variant="h3">Funksiyalar üzrə (bu ay)</AppText>
        {data.featuresThisMonth.length ? (
          <InfoRows
            rows={data.featuresThisMonth.map(f => [f.label, `${formatNumber(f.requests)} sorğu · ${usd(f.costUsd)}`])}
          />
        ) : (
          <AppText variant="small" tone="muted">
            Bu ay hələ AI sorğusu olmayıb.
          </AppText>
        )}
      </Card>

      <AppText variant="h3">Müəllimlər</AppText>
      {data.teachers.length === 0 ? (
        <AppText variant="small" tone="muted">
          Hələ istifadə yoxdur.
        </AppText>
      ) : null}
      {data.teachers.map(t => (
        <Card key={t.userId} style={styles.card}>
          <AppText variant="label" tone="heading">
            {t.fullName}
          </AppText>
          <AppText variant="small" tone="muted">
            {t.email}
          </AppText>
          <AppText variant="small">
            Bu ay {t.requestsThisMonth} sorğu, {usd(t.costThisMonthUsd)} · cəmi {usd(t.costTotalUsd)}
            {t.lastUsedAt ? ` · ${formatDateTime(t.lastUsedAt)}` : ''}
          </AppText>
          <View style={styles.row}>
            {t.quotas.map(q => (
              <StatusBadge key={q.feature} tone={q.remaining <= 0 ? 'danger' : 'neutral'}>
                {`${q.label}: ${q.remaining}/${q.limit}`}
              </StatusBadge>
            ))}
          </View>
          <Button
            size="sm"
            variant="ghost"
            onPress={() => {
              setEmail(t.email);
              toast('E-poçt yuxarıdakı «Müəllimə əlavə limit» formasına yazıldı.');
            }}
          >
            Əlavə limit ver
          </Button>
        </Card>
      ))}

      <AppText variant="h3">Son sorğular</AppText>
      <Card padded={false}>
        {data.recent.map((item, index) => (
          <View key={index} style={[styles.log, divider(index)]}>
            <AppText variant="small">
              {item.fullName ?? '—'} · {item.label}
              {item.success ? '' : ' (uğursuz)'}
            </AppText>
            <AppText variant="caption" tone="muted">
              {formatDateTime(item.createdAt)} · {usd(item.costUsd)}
              {item.costEstimated ? ' (təxmini)' : ''} · {item.model}
            </AppText>
          </View>
        ))}
        {data.recent.length === 0 ? (
          <AppText variant="small" tone="muted" style={styles.log}>
            Hələ sorğu yoxdur.
          </AppText>
        ) : null}
      </Card>
    </FormScreen>
  );
}

const toText = (limits: AiLimits) => ({
  ...Object.fromEntries(FIELDS.map(field => [field.key, String(limits[field.key])])),
  monthlyBudgetUsd: String(limits.monthlyBudgetUsd),
}) as Record<keyof AiLimits, string>;

/** Ümumi AI limitləri və aylıq xərc həddi — saxlanan kimi işləyir. */
function LimitsForm({ limits, onSaved }: { limits: AiLimits; onSaved: (summary: AiUsageSummary) => void }) {
  const [values, setValues] = useState(() => toText(limits));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof AiLimits, value: string) => setValues(current => ({ ...current, [key]: value }));

  async function save() {
    setError(null);
    const budget = Number(values.monthlyBudgetUsd.replace(',', '.'));
    if (!Number.isFinite(budget) || budget < 1 || budget > 1000) {
      return setError('Aylıq xərc həddi 1-1000 dollar aralığında olmalıdır.');
    }
    for (const field of FIELDS) {
      const min = field.key === 'globalDailyRequests' ? 1 : 0;
      const value = values[field.key].trim();
      if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > 10000) {
        return setError(`${field.label}: ${min}-10000 aralığında tam ədəd yazın.`);
      }
    }
    setSaving(true);
    try {
      const numbers = Object.fromEntries(FIELDS.map(field => [field.key, Number(values[field.key])]));
      const summary = await adminApi.updateAiLimits({ ...numbers, monthlyBudgetUsd: budget } as AiLimits);
      setValues(toText(summary.limits));
      onSaved(summary);
      toast('Limitlər yadda saxlanıldı.', 'success');
    } catch (err) {
      setError(apiErrorMessage(err, 'Limitlər saxlanmadı.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card style={styles.card}>
      <AppText variant="h3">Limitlər</AppText>
      <AppText variant="small" tone="muted">
        Dəyişiklik dərhal işləyir. Müəllim limitləri admin hesabına aid deyil, saytın ümumi limitləri isə aiddir.
      </AppText>
      <Input
        label="Aylıq xərc həddi ($)"
        keyboardType="decimal-pad"
        value={values.monthlyBudgetUsd}
        onChangeText={value => set('monthlyBudgetUsd', value)}
        hint="80%-də sizə bildiriş gəlir, dolanda AI ayın sonuna qədər dayanır."
      />
      {FIELDS.map(field => (
        <Input
          key={field.key}
          label={`${field.label} (${field.hint})`}
          keyboardType="number-pad"
          value={values[field.key]}
          onChangeText={value => set(field.key, value)}
        />
      ))}
      <ErrorNote message={error} />
      <Button loading={saving} onPress={save}>
        Yadda saxla
      </Button>
    </Card>
  );
}

function GrantForm({ email, setEmail }: { email: string; setEmail: (email: string) => void }) {
  const client = useQueryClient();
  const [feature, setFeature] = useState('openGrade');
  const [amount, setAmount] = useState('100');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function grant() {
    const value = Math.round(Number(amount));
    if (!email.trim()) return toast('Müəllimin e-poçtunu yazın.');
    if (!Number.isFinite(value) || value < 1) return toast('Əlavə sayı 1 və ya daha çox olsun.');
    setBusy(true);
    try {
      const quota = await adminApi.grantAiQuota({
        email: email.trim(),
        feature,
        amount: value,
        note: note.trim() || undefined,
      });
      const item = quota.features.find(f => f.feature === feature);
      toast(item ? `Əlavə olundu: indi ${item.remaining}/${item.limit} qalıb.` : 'Əlavə olundu.', 'success');
      setNote('');
      client.invalidateQueries({ queryKey: KEY });
    } catch (err) {
      toast(apiErrorMessage(err, 'Limit artırılmadı.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={styles.card}>
      <AppText variant="h3">Müəllimə əlavə limit</AppText>
      <Input
        label="Müəllimin e-poçtu"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="muellim@gmail.com"
        value={email}
        onChangeText={setEmail}
      />
      <Select label="Funksiya" value={feature} options={GRANT_FEATURES} onChange={setFeature} />
      <Input label="Əlavə say" keyboardType="number-pad" maxLength={5} value={amount} onChangeText={setAmount} />
      <Input label="Qeyd (istəyə bağlı)" maxLength={500} placeholder="məs. ödəniş, dekabr" value={note} onChangeText={setNote} />
      <Button loading={busy} onPress={grant}>
        Limiti artır
      </Button>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  log: { padding: spacing.md, gap: 2 },
});
