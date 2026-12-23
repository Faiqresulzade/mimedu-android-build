import React from 'react';
import { StyleSheet, View } from 'react-native';
import { parseMatch, readable, rule } from '../../lib/openAnswer';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { OpenQuestionKind } from '../../types';
import { AppText, Input } from '../ui';

interface OpenAnswerFieldProps {
  kind: OpenQuestionKind;
  /** Cavabın yazılış nümunəsi. */
  hint: string;
  orderMatters: boolean;
  matchKeys: string[];
  value: string;
  label: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
}

const inputProps = {
  autoCapitalize: 'none',
  autoCorrect: false,
  autoComplete: 'off',
} as const;

/** «1-a,c; 2-b» ↔ xanalar. */
function readBoxes(value: string, keys: string[]): Record<string, string> {
  const parts = value.split(';').map(part => part.trim());
  return Object.fromEntries(
    keys.map(key => [key, parts.find(part => part.startsWith(`${key}-`))?.slice(key.length + 1) ?? '']),
  );
}

/** Açıq sualın cavab xanası: nümunə həm xanada, həm üstündə görünür (saytdakı ilə eyni). */
export function OpenAnswerField({
  kind,
  hint,
  orderMatters,
  matchKeys,
  value,
  label,
  disabled = false,
  onChange,
}: OpenAnswerFieldProps) {
  const { app } = useAppTheme();
  const boxes = kind === 'Match' && matchKeys.length > 0;
  const values = boxes ? readBoxes(value, matchKeys) : {};
  const samples: Record<string, string> = boxes
    ? Object.fromEntries(parseMatch(hint).map(pair => [pair.key, pair.values]))
    : {};

  function setBox(key: string, text: string) {
    const next: Record<string, string> = {
      ...values,
      [key]: text.replace(/;/g, ','),
    };
    onChange?.(
      matchKeys
        .filter(item => next[item].trim())
        .map(item => `${item}-${next[item]}`)
        .join('; '),
    );
  }

  return (
    <View style={styles.gap}>
      <View style={[styles.hint, { backgroundColor: app.chipBg }]}>
        <AppText variant="small">
          Cavabı belə yazın:{' '}
          <AppText variant="small" tone="heading" style={styles.bold}>
            {hint}
          </AppText>
        </AppText>
        <AppText variant="caption" tone="muted">
          {rule(kind, orderMatters)}
        </AppText>
      </View>
      {boxes ? (
        matchKeys.map(key => (
          <View key={key} style={styles.row}>
            <AppText style={[styles.key, { color: app.primary }]}>{key} –</AppText>
            <View style={styles.flex}>
              <Input
                {...inputProps}
                accessibilityLabel={`${label}, ${key}`}
                maxLength={30}
                editable={!disabled}
                placeholder={samples[key] ? `məs. ${samples[key]}` : ''}
                value={values[key]}
                onChangeText={text => setBox(key, text)}
              />
            </View>
          </View>
        ))
      ) : (
        <Input
          {...inputProps}
          accessibilityLabel={label}
          maxLength={100}
          editable={!disabled}
          placeholder={`məs. ${hint}`}
          value={value}
          onChangeText={onChange}
        />
      )}
      {!readable(kind, value) ? (
        <AppText variant="caption" style={{ color: palette.danger.text }}>
          Sistem bu yazını tanımır. Nümunədəki kimi yazın.
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.sm },
  hint: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  bold: { fontFamily: fonts.bold },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  key: { width: 32, textAlign: 'right', fontFamily: fonts.bold, fontSize: 16 },
  flex: { flex: 1 },
});
