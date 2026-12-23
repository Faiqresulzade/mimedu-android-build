import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { examsApi } from '../../api';
import { ExamQuestionCard } from '../../components/exam/ExamQuestionCard';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { AppText } from '../../components/ui';
import { queryKeys } from '../../lib/queryKeys';
import { spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

/** Moderator suallara və işarələnmiş düzgün cavablara baxır. */
export function ExamQuestionsScreen({ route }: RootStackScreenProps<'ExamQuestions'>) {
  const { id } = route.params;
  const query = useQuery({ queryKey: queryKeys.examContent(id), queryFn: () => examsApi.content(id) });
  let number = 0;

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        errorFallback="Suallar açılmadı."
      >
        <AppText variant="h2">{query.data?.name}</AppText>
        {query.data?.sections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <AppText variant="h3">{section.subject}</AppText>
            {section.questions.map((question, index) => (
              <ExamQuestionCard
                key={index}
                index={number++}
                questionText={question.questionText}
                imageUrl={question.imageUrl}
                options={question.options}
                // Seçim yoxdur, yalnız düzgün cavab işarələnir.
                selectedIndex={question.correctOptionIndex}
                correctOptionIndex={question.correctOptionIndex}
                open={{ kind: question.kind, text: '', correctAnswer: question.correctAnswer, isCorrect: true }}
                disabled
              />
            ))}
          </View>
        ))}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.md } });
