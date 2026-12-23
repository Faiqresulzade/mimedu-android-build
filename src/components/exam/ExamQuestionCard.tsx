import React, { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { fileUrl } from '../../api';
import { AppText, Card } from '../ui';
import { MathText } from '../MathText';
import { OpenAnswerField } from './OpenAnswerField';
import { OptionButton, type OptionState } from './OptionButton';
import { defaultHint, isOpen } from '../../lib/openAnswer';
import type { ExamQuestionKind } from '../../types';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

interface ExamQuestionCardProps {
  index: number;
  questionText: string;
  imageUrl?: string | null;
  options: string[];
  selectedIndex: number | null;
  /** Nəticə ekranında doludur — cavab açarı göstərilir. */
  correctOptionIndex?: number;
  /** Səhv seçimin yanındakı yazı. */
  pickLabel?: string;
  disabled?: boolean;
  onSelect?: (optionIndex: number) => void;
  /** Açıq sual: variant əvəzinə cavab xanası. */
  open?: {
    kind?: ExamQuestionKind;
    hint?: string | null;
    orderMatters?: boolean;
    matchKeys?: string[] | null;
    text: string;
    onChange?: (text: string) => void;
    /** Nəticə ekranında doludur. */
    correctAnswer?: string | null;
    isCorrect?: boolean;
  };
}

export const ExamQuestionCard = memo(function ExamQuestionCardView({
  index,
  questionText,
  imageUrl,
  options,
  selectedIndex,
  correctOptionIndex,
  pickLabel = 'Sizin cavab',
  disabled = false,
  onSelect,
  open,
}: ExamQuestionCardProps) {
  const { app } = useAppTheme();
  const reviewing = correctOptionIndex !== undefined;
  const openKind = isOpen(open?.kind) ? open.kind : null;
  const empty = openKind ? !open?.text && !open?.isCorrect : selectedIndex === null;

  return (
    <Card style={styles.card}>
      <View style={styles.head} accessibilityRole="header">
        <View style={[styles.number, { backgroundColor: app.chipBg }]}>
          <AppText style={[styles.numberText, { color: app.primary }]}>{index + 1}</AppText>
        </View>
        <View style={styles.flex}>
          {questionText ? <MathText text={questionText} color={palette.brand.navy} bold /> : null}
          {imageUrl ? (
            <Image
              source={{ uri: fileUrl(imageUrl) }}
              style={[styles.image, { borderColor: app.border }]}
              resizeMode="contain"
              accessibilityLabel={`Sual ${index + 1} şəkli`}
            />
          ) : null}
        </View>
      </View>

      {open && openKind && !reviewing ? (
        <OpenAnswerField
          kind={openKind}
          hint={open.hint || defaultHint(openKind, '', Boolean(open.orderMatters))}
          orderMatters={Boolean(open.orderMatters)}
          matchKeys={open.matchKeys ?? []}
          value={open.text}
          label={`Sual ${index + 1}, cavab`}
          disabled={disabled}
          onChange={open.onChange}
        />
      ) : null}
      {open && openKind && reviewing ? (
        <View style={styles.options}>
          {open.text ? (
            <View style={[styles.answer, open.isCorrect ? styles.right : styles.wrong]}>
              <AppText variant="caption" style={open.isCorrect ? styles.rightText : styles.wrongText}>
                {pickLabel}
              </AppText>
              <AppText style={open.isCorrect ? styles.rightText : styles.wrongText}>
                {open.text} {open.isCorrect ? '✓' : '✗'}
              </AppText>
            </View>
          ) : null}
          {!open.isCorrect || !open.text ? (
            <View style={[styles.answer, styles.right]}>
              <AppText variant="caption" style={styles.rightText}>
                Düzgün cavab
              </AppText>
              <AppText style={styles.rightText}>{open.correctAnswer}</AppText>
            </View>
          ) : null}
        </View>
      ) : null}

      <View accessibilityRole="radiogroup" style={styles.options}>
        {options.map((option, optionIndex) => {
          const selected = selectedIndex === optionIndex;
          const correct = reviewing && correctOptionIndex === optionIndex;
          const wrongPick = reviewing && selected && !correct;
          const state: OptionState = correct ? 'correct' : wrongPick ? 'wrong' : selected ? 'selected' : 'idle';
          return (
            <OptionButton
              key={optionIndex}
              label={String.fromCharCode(65 + optionIndex)}
              text={option}
              state={state}
              disabled={disabled}
              note={correct ? 'Doğru' : wrongPick ? pickLabel : undefined}
              onPress={() => onSelect?.(optionIndex)}
            />
          );
        })}
      </View>

      {reviewing && empty ? (
        <AppText variant="caption" tone="faint">
          Bu suala cavab verilməyib.
        </AppText>
      ) : null}
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  head: { flexDirection: 'row', gap: spacing.md },
  number: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontFamily: fonts.bold, fontSize: 13 },
  flex: { flex: 1, gap: spacing.sm },
  image: {
    width: '100%',
    height: 220,
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: '#fff',
  },
  options: { gap: spacing.sm },
  answer: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  right: { borderColor: palette.free.text, backgroundColor: palette.free.bg },
  wrong: {
    borderColor: palette.danger.text,
    backgroundColor: palette.danger.bg,
  },
  rightText: { color: palette.free.text, fontFamily: fonts.semibold },
  wrongText: { color: palette.danger.text, fontFamily: fonts.semibold },
});
