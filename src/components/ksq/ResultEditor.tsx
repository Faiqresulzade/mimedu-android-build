import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Chip, Input } from '../ui';
import {
  computeScore,
  formatScore,
  keyReady,
  KSQ_VARIANTS,
  normalize,
  normalizeClass,
  variantKey,
} from '../../lib/ksq';
import { radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  KsqLetter,
  KsqResult,
  KsqTest,
  KsqVariant,
  SaveKsqResultRequest,
} from '../../types';
import { BubbleRow } from './BubbleRow';
import { ScoreInput } from './ScoreInput';

interface ResultEditorProps {
  result: KsqResult;
  test: KsqTest;
  classes: string[];
  saving: boolean;
  onSave: (request: SaveKsqResultRequest) => void;
  onCancel: () => void;
}

/** Saxlanmış nəticəni düzəltmək: ad, sinif, variant, cavablar, açıq sualların balı. AI-a sorğu getmir. */
export function ResultEditor({
  result,
  test,
  classes,
  saving,
  onSave,
  onCancel,
}: ResultEditorProps) {
  const { app } = useAppTheme();
  const closed = test.closedPoints.length;
  const open = test.openPoints.length;
  const [ad, setAd] = useState(result.ad);
  const [sinif, setSinif] = useState(result.sinif);
  const [variant, setVariant] = useState<KsqVariant>(result.variant);
  const [cavablar, setCavablar] = useState<(KsqLetter | null)[]>(() =>
    normalize(result.cavablar, closed, null),
  );
  const [aciq, setAciq] = useState<(number | null)[]>(() =>
    normalize<number | null>(
      result.aciq.map(v => (v === null || v === undefined ? null : Number(v))),
      open,
      null,
    ),
  );
  const key = variantKey(test, variant);
  const ready = keyReady(key, closed);
  const score = computeScore(
    test.closedPoints,
    test.openPoints,
    key,
    cavablar,
    aciq,
  );

  return (
    <View
      style={[
        styles.box,
        { borderColor: app.primary, backgroundColor: app.surface },
      ]}
    >
      <AppText variant="h3">
        {ready ? formatScore(score.bal) : '—'} / {formatScore(score.max)}
      </AppText>
      <Input
        label="Şagirdin adı və soyadı"
        maxLength={200}
        value={ad}
        onChangeText={setAd}
        autoCapitalize="words"
      />
      <Input
        label="Sinif"
        maxLength={20}
        value={sinif}
        onChangeText={setSinif}
        onBlur={() => setSinif(normalizeClass(sinif))}
      />
      {classes.length > 1 ? (
        <View style={styles.row}>
          {classes.slice(0, 12).map(item => (
            <Chip
              key={item}
              active={sinif === item}
              onPress={() => setSinif(item)}
            >
              {item}
            </Chip>
          ))}
        </View>
      ) : null}
      <View style={styles.row}>
        {KSQ_VARIANTS.filter(v => keyReady(variantKey(test, v), closed)).map(
          v => (
            <Chip key={v} active={variant === v} onPress={() => setVariant(v)}>
              {`${v} variantı`}
            </Chip>
          ),
        )}
      </View>
      <View>
        {cavablar.map((answer, i) => (
          <BubbleRow
            key={i}
            number={i + 1}
            value={answer}
            correct={ready ? key[i] : null}
            onChange={letter =>
              setCavablar(current =>
                current.map((item, k) => (k === i ? letter : item)),
              )
            }
          />
        ))}
      </View>
      {aciq.map((value, j) => (
        <View key={j} style={styles.row}>
          <AppText variant="small">Açıq {closed + j + 1}:</AppText>
          <ScoreInput
            value={value}
            max={test.openPoints[j]}
            label={`${closed + j + 1}. açıq sualın balı`}
            onChange={next =>
              setAciq(current =>
                current.map((item, k) => (k === j ? next : item)),
              )
            }
          />
          <AppText variant="small" tone="faint">
            / {test.openPoints[j]}
          </AppText>
        </View>
      ))}
      <View style={styles.row}>
        <Button
          size="sm"
          loading={saving}
          disabled={!ready}
          onPress={() =>
            onSave({
              testId: test.id,
              sinif: normalizeClass(sinif),
              ad: ad.trim(),
              variant,
              kod: result.kod,
              cavablar,
              aciq,
            })
          }
        >
          Yadda saxla
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={saving}
          onPress={onCancel}
        >
          Ləğv et
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
    margin: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
