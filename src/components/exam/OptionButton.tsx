import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../ui';
import { MathText } from '../MathText';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';

interface OptionButtonProps {
  label: string;
  text: string;
  state: OptionState;
  disabled?: boolean;
  /** Nəticə rejimində sağda göstərilən qeyd ("Doğru", "Sizin cavab"). */
  note?: string;
  onPress?: () => void;
}

/** Test variantı — sınaq, quiz və cavab açarında eyni görünüş. */
export const OptionButton = memo(function OptionButtonView({
  label,
  text,
  state,
  disabled,
  note,
  onPress,
}: OptionButtonProps) {
  const { app } = useAppTheme();
  const tones: Record<OptionState, { border: string; bg: string }> = {
    idle: { border: app.border, bg: app.surface },
    selected: { border: app.primary, bg: palette.online.bg },
    correct: { border: palette.free.text, bg: palette.free.bg },
    wrong: { border: palette.danger.text, bg: palette.danger.bg },
  };
  const tone = tones[state];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: state === 'selected', disabled }}
      accessibilityLabel={`Variant ${label}: ${text.replace(/\$/g, '')}${note ? `. ${note}` : ''}`}
      style={({ pressed }) => [
        styles.option,
        { borderColor: tone.border, backgroundColor: pressed && state === 'idle' ? app.hoverBg : tone.bg },
      ]}
    >
      <View style={[styles.letter, { borderColor: state === 'idle' ? app.border : tone.border }]}>
        <AppText style={[styles.letterText, { color: state === 'idle' ? app.faint : tone.border }]}>{label}</AppText>
      </View>
      <View style={styles.text}>
        <MathText text={text} />
      </View>
      {note ? <AppText style={[styles.note, { color: tone.border }]}>{note}</AppText> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 52,
  },
  letter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontFamily: fonts.bold, fontSize: 12 },
  text: { flex: 1 },
  note: { fontFamily: fonts.bold, fontSize: 12 },
});
