import React, { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../ui';
import { KSQ_LETTERS } from '../../lib/ksq';
import { fonts, palette, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { KsqLetter } from '../../types';

const CORRECT = '#0e7c6b';
const WRONG = '#c0392b';

interface BubbleRowProps {
  number: number;
  value: KsqLetter | null;
  /** Eyni qabarcığa təkrar toxunmaq seçimi ləğv edir. */
  onChange: (value: KsqLetter | null) => void;
  /** Yoxlama rejimi: düzgün cavab. Verilibsə seçim yaşıl/qırmızı rənglənir. */
  correct?: KsqLetter | null;
  /** AI bu sualı əminliklə oxumayıb. */
  unsure?: boolean;
  disabled?: boolean;
  /** Sağ tərəfdə (məs. sualın balı). */
  aside?: ReactNode;
}

export const BubbleRow = memo(function BubbleRowView({
  number,
  value,
  onChange,
  correct,
  unsure = false,
  disabled = false,
  aside,
}: BubbleRowProps) {
  const { app } = useAppTheme();
  const checking = correct !== undefined;

  function bubbleStyle(letter: KsqLetter) {
    const selected = value === letter;
    if (checking) {
      if (selected) {
        const color = letter === correct ? CORRECT : WRONG;
        return { bg: color, border: color, text: palette.white, ring: false };
      }
      if (letter === correct)
        return {
          bg: palette.white,
          border: CORRECT,
          text: CORRECT,
          ring: true,
        };
    } else if (selected) {
      return {
        bg: app.primary,
        border: app.primary,
        text: palette.white,
        ring: false,
      };
    }
    return {
      bg: app.surface,
      border: app.border,
      text: app.textSecondary,
      ring: false,
    };
  }

  return (
    <View style={[styles.row, unsure && { backgroundColor: palette.paid.bg }]}>
      <AppText
        style={[
          styles.number,
          { color: unsure ? palette.paid.text : app.muted },
        ]}
        accessibilityLabel={
          unsure ? `${number}. sual, AI əmin deyil` : undefined
        }
      >
        {number}
        {unsure ? '?' : ''}
      </AppText>
      <View style={styles.bubbles}>
        {KSQ_LETTERS.map(letter => {
          const s = bubbleStyle(letter);
          return (
            <Pressable
              key={letter}
              disabled={disabled}
              onPress={() => onChange(value === letter ? null : letter)}
              accessibilityRole="radio"
              accessibilityState={{ checked: value === letter, disabled }}
              accessibilityLabel={`${number}. sual, ${letter}`}
              hitSlop={2}
              style={[
                styles.bubble,
                { backgroundColor: s.bg, borderColor: s.border },
                s.ring && styles.ring,
                disabled && styles.disabled,
              ]}
            >
              <AppText
                style={[styles.letter, { color: s.text }]}
                maxFontSizeMultiplier={1.2}
              >
                {letter}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {aside ? <View style={styles.aside}>{aside}</View> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 3,
  },
  number: {
    width: 30,
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  bubbles: { flexDirection: 'row', gap: 6 },
  bubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { fontFamily: fonts.semibold, fontSize: 14 },
  disabled: { opacity: 0.6 },
  ring: { borderWidth: 2.5 },
  aside: { marginLeft: 'auto' },
});
