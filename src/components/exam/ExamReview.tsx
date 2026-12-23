import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../theme';
import type { ExamResultSection } from '../../types';
import { AppText } from '../ui';
import { ExamQuestionCard } from './ExamQuestionCard';

/** Sual-sual cavab açarı: iştirakçının nəticəsi və müəllimin baxışı üçün. */
export function ExamReview({ sections, pickLabel }: { sections: ExamResultSection[]; pickLabel?: string }) {
  let number = 0;
  return (
    <>
      {sections.map(section => (
        <View key={section.sectionId} style={styles.section}>
          {sections.length > 1 ? <AppText variant="h3">{section.subject}</AppText> : null}
          {[...section.questions]
            .sort((a, b) => a.orderIndex - b.orderIndex)
            .map(question => (
              <ExamQuestionCard
                key={question.questionId}
                index={number++}
                questionText={question.questionText}
                imageUrl={question.imageUrl}
                options={question.options}
                selectedIndex={question.selectedIndex}
                correctOptionIndex={question.correctOptionIndex}
                open={{
                  kind: question.kind,
                  text: question.answerText ?? '',
                  correctAnswer: question.correctAnswer,
                  isCorrect: question.isCorrect,
                }}
                pickLabel={pickLabel}
                disabled
              />
            ))}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.md } });
