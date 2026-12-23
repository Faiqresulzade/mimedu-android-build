import React, { memo } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText, Button, Card, Chip } from '../ui';
import { BubbleRow } from './BubbleRow';
import { QuotaNote } from './QuotaNote';
import { ScoreInput } from './ScoreInput';
import type { UploadFile } from '../../api';
import { AI_MAX_IMAGES, useKsqQuota } from '../../hooks/useKsqQuota';
import { pickImages, takePhoto } from '../../lib/pickImages';
import {
  computeScore,
  formatScore,
  keyReady,
  KSQ_VARIANTS,
  variantKey,
} from '../../lib/ksq';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { KsqLetter, KsqTest, KsqVariant } from '../../types';

export type ScanStatus = 'waiting' | 'processing' | 'done' | 'error';

/** Açıq sualın AI ilə meyara görə yoxlanması. */
export interface OpenCheck {
  status: 'run' | 'done' | 'nf' | 'err';
  bal?: number;
  eminlik?: string;
  oxunan?: string;
  qeyd?: string;
  err?: string;
  items?: { meyar: string; bal: number; max: number; izah: string }[];
  /** Müəllim AI-ın balını əl ilə dəyişib. */
  manual?: boolean;
}

/** Yoxla siyahısındakı bir kart. Şəkil yalnız cihazın keşində qalır (önizləmə üçün). */
export interface Scan {
  id: string;
  /** Boşdursa kart əllə daxil edilib (şəkilsiz). */
  uri: string;
  fileName: string;
  mime: string;
  status: ScanStatus;
  error: string | null;
  ad: string;
  variant: KsqVariant;
  kod: string;
  cavablar: (KsqLetter | null)[];
  /** Şagird bu sualı boş buraxıb (0 bal, şübhəli deyil). */
  blank: boolean[];
  /** Açıq suallara bal: müəllimin yazdığı, kartda oxunan və ya AI-ın verdiyi. */
  aciq: (number | null)[];
  /** AI-ın açıq suallarda oxuduğu mətn — yalnız ipucu. */
  aciqText: (string | null)[];
  /** AI-ın açıq sual yoxlaması (sual üzrə). */
  checks: (OpenCheck | null)[];
  /** Açıq sualın cavabı başqa səhifədədirsə — əlavə şəkillər. */
  extra: UploadFile[];
  unsure: number[];
  eminlik: string | null;
  qeyd: string | null;
  saved: boolean;
  saving: boolean;
  expanded: boolean;
  /** Kartın sinfi — əlavə olunanda götürülür, sonra ekranda sinif dəyişsə də qalır. */
  sinif: string;
  /** Ad boşdur — "Adsız saxla" təsdiqi gözlənilir. */
  askName?: boolean;
}

export function hasAnyAnswer(scan: Scan) {
  return (
    scan.cavablar.some(c => c !== null) ||
    scan.aciq.some(a => a !== null) ||
    scan.blank.some(Boolean)
  );
}

export function gradingInProgress(scan: Scan) {
  return scan.checks.some(check => check?.status === 'run');
}

function statusBadge(scan: Scan): { label: string; bg: string; text: string } {
  if (scan.saved) return { label: 'Saxlanıb', ...palette.online };
  if (scan.status === 'waiting')
    return {
      label: 'Növbədə',
      bg: palette.brand.chipBg,
      text: palette.brand.muted,
    };
  if (scan.status === 'processing')
    return { label: 'Oxunur…', ...palette.online };
  if (scan.status === 'error') return { label: 'Oxunmadı', ...palette.danger };
  const blanks = scan.blank.filter(Boolean).length;
  const suffix = blanks ? ` · ${blanks} boş` : '';
  if (scan.unsure.length > 0)
    return {
      label: `Yoxlayın: ${scan.unsure.length} sual aydın deyil${suffix}`,
      ...palette.paid,
    };
  if (scan.eminlik === 'aşağı')
    return { label: `Şəkil zəifdir, yoxlayın${suffix}`, ...palette.paid };
  return { label: `${scan.uri ? 'Oxundu' : 'Əllə'}${suffix}`, ...palette.live };
}

function checkBadge(
  check: OpenCheck,
  max: number,
): { label: string; bg: string; text: string } {
  if (check.status === 'run')
    return { label: 'AI meyara görə yoxlayır…', ...palette.online };
  if (check.status === 'nf')
    return { label: 'Cavab şəkildə tapılmadı', ...palette.paid };
  if (check.status === 'err')
    return { label: check.err ?? 'Yoxlama alınmadı', ...palette.danger };
  const low = Boolean(check.eminlik) && check.eminlik !== 'yüksək';
  return {
    label:
      (check.manual
        ? 'Müəllim düzəldib'
        : `AI: ${formatScore(check.bal ?? 0)} / ${max}`) +
      (check.eminlik ? ` · əminlik: ${check.eminlik}` : ''),
    ...(low ? palette.paid : palette.live),
  };
}

interface ScanCardProps {
  scan: Scan;
  test: KsqTest;
  onChange: (id: string, patch: Partial<Scan>) => void;
  /** `withoutName` — müəllim adsız saxlamağı təsdiqləyib. */
  onSave: (scan: Scan, withoutName?: boolean) => void;
  onRetry: (id: string) => void;
  onRemove: (scan: Scan) => void;
  /** Açıq sualı AI ilə meyara görə (yenidən) yoxla. */
  onGrade: (id: string, openIndex: number) => void;
  onAddExtra: (id: string, files: UploadFile[]) => void;
}

export const ScanCard = memo(function ScanCardView({
  scan,
  test,
  onChange,
  onSave,
  onRetry,
  onRemove,
  onGrade,
  onAddExtra,
}: ScanCardProps) {
  const { app } = useAppTheme();
  const closedCount = test.closedPoints.length;
  const key = variantKey(test, scan.variant);
  const ready = keyReady(key, closedCount);
  const busy = scan.status === 'waiting' || scan.status === 'processing';
  const locked = busy || scan.saved || scan.saving;
  const score = computeScore(
    test.closedPoints,
    test.openPoints,
    key,
    scan.cavablar,
    scan.aciq,
  );
  const badge = statusBadge(scan);
  const { canUse } = useKsqQuota();
  const imageCount = (scan.uri ? 1 : 0) + scan.extra.length;
  const anyCriteria = test.openQuestions.some(q => q.meyar.trim());
  const patch = (value: Partial<Scan>) => onChange(scan.id, value);

  function setAnswer(index: number, letter: KsqLetter | null) {
    const next = [...scan.cavablar];
    next[index] = letter;
    const blank = [...scan.blank];
    blank[index] = letter === null;
    patch({
      cavablar: next,
      blank,
      unsure: scan.unsure.filter(n => n !== index + 1),
    });
  }

  function setOpen(index: number, value: number | null) {
    const next = [...scan.aciq];
    next[index] = value;
    const checks = [...scan.checks];
    const check = checks[index];
    if (check?.status === 'done') checks[index] = { ...check, manual: true };
    patch({ aciq: next, checks });
  }

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        {scan.uri ? (
          <Pressable
            onPress={() => patch({ expanded: !scan.expanded })}
            accessibilityRole="imagebutton"
            accessibilityLabel={scan.expanded ? 'Şəkli kiçilt' : 'Şəkli böyüt'}
            style={[
              styles.thumb,
              { borderColor: app.border, backgroundColor: app.chipBg },
            ]}
          >
            <Image
              source={{ uri: scan.uri }}
              style={styles.fill}
              resizeMode="cover"
            />
          </Pressable>
        ) : null}
        <View style={styles.flex}>
          <View style={styles.headRow}>
            <View style={[styles.badge, { backgroundColor: badge.bg }]}>
              {scan.status === 'processing' && !scan.saved ? (
                <ActivityIndicator size="small" color={badge.text} />
              ) : null}
              <AppText style={[styles.badgeText, { color: badge.text }]}>
                {badge.label}
              </AppText>
            </View>
            <AppText style={styles.score}>
              {ready ? formatScore(score.bal) : '—'}
              <AppText variant="small" tone="muted">
                {' '}
                / {formatScore(score.max)}
              </AppText>
            </AppText>
          </View>
          {scan.error ? (
            <AppText variant="small" tone="danger">
              {scan.error}
            </AppText>
          ) : null}
          <AppText variant="caption" tone="muted">
            Sinif: {scan.sinif}
          </AppText>
          {scan.qeyd ? (
            <AppText variant="small" tone="muted">
              {scan.qeyd}
            </AppText>
          ) : null}
          {!ready ? (
            <AppText variant="small" tone="danger">
              {scan.variant} variantının açarı hazır deyil — açarı tamamlayın.
            </AppText>
          ) : null}
        </View>
      </View>

      {scan.expanded && scan.uri ? (
        <Pressable
          onPress={() => patch({ expanded: false })}
          accessibilityLabel="Şəkli bağla"
        >
          <Image
            source={{ uri: scan.uri }}
            style={[styles.big, { borderColor: app.border }]}
            resizeMode="contain"
          />
        </Pressable>
      ) : null}

      <TextInput
        style={[
          styles.field,
          { borderColor: app.border, color: app.text },
          locked && { backgroundColor: app.chipBg },
        ]}
        placeholder="Şagirdin adı və soyadı"
        placeholderTextColor={app.faint}
        accessibilityLabel="Şagirdin adı və soyadı"
        maxLength={200}
        value={scan.ad}
        editable={!locked}
        onChangeText={ad => patch({ ad, askName: false })}
      />
      <View style={styles.row}>
        {KSQ_VARIANTS.map(v => (
          <Chip
            key={v}
            active={scan.variant === v}
            onPress={() =>
              !locked &&
              keyReady(variantKey(test, v), closedCount) &&
              patch({ variant: v })
            }
          >
            {`${v} variantı`}
          </Chip>
        ))}
        <TextInput
          style={[
            styles.field,
            styles.code,
            { borderColor: app.border, color: app.text },
            locked && { backgroundColor: app.chipBg },
          ]}
          placeholder="Kod"
          placeholderTextColor={app.faint}
          accessibilityLabel="Kod"
          maxLength={50}
          value={scan.kod}
          editable={!locked}
          onChangeText={kod => patch({ kod })}
        />
      </View>

      <View style={styles.rows}>
        {scan.cavablar.map((answer, i) => (
          <BubbleRow
            key={i}
            number={i + 1}
            value={answer}
            correct={ready ? key[i] : null}
            unsure={scan.unsure.includes(i + 1)}
            disabled={locked}
            onChange={letter => setAnswer(i, letter)}
            aside={
              <AppText variant="caption" tone="faint">
                {ready && answer !== null && answer === key[i]
                  ? `+${test.closedPoints[i]}`
                  : answer === null && scan.blank[i]
                  ? 'boş'
                  : '0'}
              </AppText>
            }
          />
        ))}
      </View>

      {test.openPoints.map((max, j) => {
        const number = closedCount + j + 1;
        const check = scan.checks[j];
        const checkTone = check ? checkBadge(check, max) : null;
        const criteria = Boolean(test.openQuestions[j]?.meyar.trim());
        return (
          <View
            key={`open-${j}`}
            style={[styles.open, { borderTopColor: app.borderLight }]}
          >
            <View style={styles.row}>
              <AppText variant="label" tone="heading">
                Açıq {number}:
              </AppText>
              <ScoreInput
                value={scan.aciq[j] ?? null}
                max={max}
                disabled={locked}
                label={`${number}. açıq sualın balı, maksimum ${max}`}
                onChange={value => setOpen(j, value)}
              />
              <AppText variant="small" tone="faint">
                / {max} bal
              </AppText>
            </View>
            {checkTone ? (
              <View style={[styles.badge, { backgroundColor: checkTone.bg }]}>
                <AppText style={[styles.badgeText, { color: checkTone.text }]}>
                  {checkTone.label}
                </AppText>
              </View>
            ) : null}
            {scan.aciqText[j] && !check ? (
              <AppText variant="small" tone="muted" numberOfLines={2}>
                Yazılıb: {scan.aciqText[j]}
              </AppText>
            ) : null}
            {check?.status === 'done' ? (
              <View style={styles.items}>
                {(check.items ?? []).map((item, k) => (
                  <AppText key={k} variant="small">
                    • {formatScore(item.bal)}/{formatScore(item.max)} —{' '}
                    {item.meyar}
                    {item.izah ? (
                      <AppText
                        variant="small"
                        tone="muted"
                      >{`\n${item.izah}`}</AppText>
                    ) : null}
                  </AppText>
                ))}
                {check.oxunan ? (
                  <AppText variant="small" tone="muted">
                    Oxunan cavab: “{check.oxunan}”
                  </AppText>
                ) : null}
                {check.qeyd ? (
                  <AppText variant="small" tone="muted">
                    {check.qeyd}
                  </AppText>
                ) : null}
              </View>
            ) : null}
            {check?.status === 'nf' ? (
              <AppText variant="small" tone="muted">
                Bu sualın cavabı şəkildə görünmür. Şagirdin yazdığı səhifənin
                şəklini əlavə edin. {check.qeyd ?? ''}
              </AppText>
            ) : null}
            {scan.saved || busy ? null : criteria ? (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  icon="creation"
                  loading={check?.status === 'run'}
                  disabled={
                    scan.saving || !canUse('openGrade') || imageCount === 0
                  }
                  onPress={() => onGrade(scan.id, j)}
                >
                  {check?.status === 'done' ? 'Yenidən yoxla' : 'AI ilə yoxla'}
                </Button>
                <QuotaNote feature="openGrade" />
              </>
            ) : (
              <AppText variant="caption" tone="muted">
                AI yoxlaması üçün Açar bölməsində bu sualın meyarını şəkillə və
                ya əllə daxil edin.
              </AppText>
            )}
          </View>
        );
      })}

      {anyCriteria && !scan.saved && !busy ? (
        <View style={styles.row}>
          <Button
            size="sm"
            variant="ghost"
            icon="camera-plus-outline"
            disabled={imageCount >= AI_MAX_IMAGES}
            onPress={async () => onAddExtra(scan.id, await takePhoto())}
          >
            Cavab səhifəsini çək
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon="image-plus"
            disabled={imageCount >= AI_MAX_IMAGES}
            onPress={async () =>
              onAddExtra(scan.id, await pickImages(AI_MAX_IMAGES))
            }
          >
            Qalereya
          </Button>
          <AppText variant="caption" tone="muted">
            {scan.extra.length > 0 ? `${scan.extra.length} əlavə şəkil · ` : ''}
            bir yoxlamaya ən çox {AI_MAX_IMAGES} şəkil
          </AppText>
        </View>
      ) : null}

      {scan.askName && !scan.saved ? (
        <View style={styles.ask}>
          <AppText variant="small" style={{ color: palette.paid.text }}>
            Şagirdin adı yazılmayıb. Adı yuxarıdakı xanaya yazın və ya adsız
            saxlayın (adı sonra Nəticələr bölməsində yaza bilərsiniz).
          </AppText>
          <Button
            size="sm"
            variant="secondary"
            disabled={scan.saving}
            onPress={() => onSave(scan, true)}
          >
            Adsız saxla
          </Button>
        </View>
      ) : null}

      <View style={styles.row}>
        {!scan.saved ? (
          <Button
            size="sm"
            icon="content-save"
            loading={scan.saving}
            disabled={busy || !ready || gradingInProgress(scan)}
            onPress={() => onSave(scan)}
          >
            Saxla
          </Button>
        ) : null}
        {scan.status === 'error' && !scan.saved ? (
          <Button
            size="sm"
            variant="secondary"
            icon="refresh"
            onPress={() => onRetry(scan.id)}
          >
            Yenidən oxu
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          disabled={scan.status === 'processing'}
          onPress={() => onRemove(scan)}
        >
          Siyahıdan çıxar
        </Button>
      </View>
      {ready && score.sehv.length > 0 ? (
        <AppText variant="small" tone="muted">
          Səhv: {score.sehv.join(', ')}
        </AppText>
      ) : null}
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg },
  head: { flexDirection: 'row', gap: spacing.md },
  thumb: {
    width: 64,
    height: 80,
    borderRadius: radius.sm,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fill: { width: '100%', height: '100%' },
  flex: { flex: 1, gap: 4 },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignSelf: 'flex-start',
    flexShrink: 1,
  },
  badgeText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 17,
    flexShrink: 1,
  },
  score: { fontFamily: fonts.bold, fontSize: 18 },
  big: { width: '100%', height: 420, borderRadius: radius.md, borderWidth: 1 },
  field: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 44,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  code: { flex: 1, minWidth: 90 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rows: { gap: 2 },
  open: { borderTopWidth: 1, paddingTop: spacing.md, gap: spacing.sm },
  items: { gap: 6 },
  ask: {
    borderRadius: radius.md,
    backgroundColor: palette.paid.bg,
    padding: spacing.md,
    gap: spacing.sm,
  },
});
