import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { examsApi } from '../../api';
import { ExamReview } from '../../components/exam/ExamReview';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { AppText } from '../../components/ui';
import { queryKeys } from '../../lib/queryKeys';
import type { RootStackScreenProps } from '../../navigation/types';

/** Müəllim bir şagirdin cavablarına baxır. */
export function TeacherExamAnswersScreen({ route }: RootStackScreenProps<'TeacherExamAnswers'>) {
  const { id, kind, name } = route.params;
  const query = useQuery({
    queryKey: queryKeys.examResult(id),
    queryFn: () => (kind === 'class' ? examsApi.classAttempt(id) : examsApi.result(id)),
  });
  const result = query.data;

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <AppText variant="h2">{name}</AppText>
      <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch} errorFallback="Nəticə açılmadı.">
        {result ? (
          <>
            <AppText tone="muted">
              {result.examName} · {result.scorePercent}% · {result.correctCount} / {result.questionCount} düz cavab
            </AppText>
            <ExamReview sections={result.sections} pickLabel="Şagirdin cavabı" />
          </>
        ) : null}
      </QueryState>
    </ScreenScroll>
  );
}
