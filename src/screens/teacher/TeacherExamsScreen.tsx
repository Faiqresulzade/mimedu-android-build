import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { examsApi } from '../../api';
import { AppText, Button, Card, EmptyState, PriceBadge } from '../../components/ui';
import { BecomeAuthorPrompt } from '../../components/BecomeAuthorPrompt';
import { ExamStatusBadge } from '../../components/exam/ExamStatusBadge';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { useAuth } from '../../hooks/useAuth';
import { queryKeys } from '../../lib/queryKeys';
import { loadDraft } from '../../lib/teacherExamDraft';
import { spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

/** Müəllimin sınaqları. Tərtib `TeacherExamBuilder`, sinif və nəticələr `TeacherExamManage`-dədir. */
export function TeacherExamsScreen({ navigation }: RootStackScreenProps<'TeacherExams'>) {
  const { user, canPublishResources } = useAuth();
  const query = useQuery({ queryKey: queryKeys.myExams, queryFn: examsApi.mine, enabled: canPublishResources });
  const [hasDraft, setHasDraft] = useState(false);
  const userId = user?.id;

  useFocusEffect(
    useCallback(() => {
      if (userId) loadDraft(userId, 'yeni').then(draft => setHasDraft(Boolean(draft)));
    }, [userId]),
  );

  if (!canPublishResources) {
    return (
      <ScreenScroll>
        <BecomeAuthorPrompt />
      </ScreenScroll>
    );
  }

  const exams = query.data ?? [];

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <AppText variant="small" tone="muted">
        Sınaq qurun, sinfə kod verin, kimin neçə bal yığdığını görün.
      </AppText>
      <Button icon="plus" onPress={() => navigation.navigate('TeacherExamBuilder')}>
        {hasDraft ? 'Qaralamaya davam et' : 'Yeni sınaq'}
      </Button>

      <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch} errorFallback="Sınaqlar yüklənmədi.">
        {exams.length === 0 ? (
          <EmptyState
            title="Hələ sınaq yaratmamısınız"
            text="Yalnız öz sinfiniz üçün olan sınaq moderasiya gözləmir."
          />
        ) : null}
        {exams.map(exam => (
          <Card
            key={exam.id}
            style={styles.card}
            onPress={() => navigation.navigate('TeacherExamManage', { id: exam.id })}
            accessibilityLabel={exam.name}
          >
            <View style={styles.badges}>
              <ExamStatusBadge exam={exam} />
              {exam.isPaid ? <PriceBadge isPaid price={exam.price} /> : null}
            </View>
            <AppText variant="h3">{exam.name}</AppText>
            <AppText variant="small" tone="muted">
              {exam.questionCount} sual · {exam.durationMinutes} dəq · {exam.attemptCount} nəfər işləyib
            </AppText>
          </Card>
        ))}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
