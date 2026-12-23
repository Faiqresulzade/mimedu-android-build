import React, { useLayoutEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import HapticFeedback from 'react-native-haptic-feedback';
import { quizApi, resourcesApi } from '../../api';
import { markQuizPassed } from '../../api/pending';
import { AppText, Button, Card } from '../../components/ui';
import { ExamQuestionCard } from '../../components/exam/ExamQuestionCard';
import { QueryState } from '../../components/QueryState';
import { useAuth } from '../../hooks/useAuth';
import { apiErrorMessage } from '../../hooks/useApiError';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { fonts, palette, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { QuizSubmitResult } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function QuizScreen({ navigation, route }: RootStackScreenProps<'Quiz'>) {
  const { resourceId } = route.params;
  const { app } = useAppTheme();
  const { user } = useAuth();
  const scrollRef = useRef<ScrollView>(null);

  const meta = useQuery({ queryKey: queryKeys.resourceQuiz(resourceId), queryFn: () => resourcesApi.quizMeta(resourceId) });
  const quizId = meta.data?.id;
  const questions = useQuery({
    queryKey: queryKeys.quizQuestions(quizId ?? ''),
    queryFn: () => quizApi.questions(quizId!),
    enabled: Boolean(quizId),
    select: list => list.slice().sort((a, b) => a.orderIndex - b.orderIndex),
  });

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useLayoutEffect(() => {
    if (meta.data) navigation.setOptions({ title: meta.data.resourceName });
  }, [navigation, meta.data]);

  const list = questions.data ?? [];

  async function submit() {
    if (!quizId) return;
    if (Object.keys(answers).length !== list.length) {
      toast('Bütün suallara cavab verin.');
      return;
    }
    setSubmitting(true);
    try {
      const submitted = await quizApi.submit(
        quizId,
        list.map(question => ({ questionId: question.id, selectedIndex: answers[question.id] })),
      );
      setResult(submitted);
      HapticFeedback.trigger(submitted.passed ? 'notificationSuccess' : 'notificationWarning');
      // TODO(backend): attempt statusu üçün endpoint əlavə olunanda silinsin.
      if (submitted.passed) await markQuizPassed(user?.id ?? '', resourceId);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    } catch (err) {
      toast(apiErrorMessage(err, 'İmtahan göndərilmədi.'), 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function retry() {
    setAnswers({});
    setResult(null);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  if (!meta.data || !questions.data) {
    return (
      <ScrollView style={{ backgroundColor: app.background }} contentContainerStyle={styles.content}>
        <QueryState
          isLoading={meta.isLoading || questions.isLoading}
          error={meta.error ?? questions.error}
          onRetry={() => (meta.error ? meta.refetch() : questions.refetch())}
          errorFallback="İmtahan tapılmadı."
        />
      </ScrollView>
    );
  }

  const tone = result?.passed ? palette.free : palette.danger;

  return (
    <View style={[styles.flex, { backgroundColor: app.background }]}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        <AppText variant="small" tone="muted">
          Keçid balı {meta.data.passPercent}% · {meta.data.questionCount} sual
        </AppText>

        {result ? (
          <Card style={[styles.result, { backgroundColor: tone.bg, borderColor: tone.bg }]}>
            <AppText style={[styles.score, { color: tone.text }]}>{result.scorePercent}%</AppText>
            <AppText variant="small" style={{ color: tone.text }}>
              {result.correctCount} / {result.totalQuestions} doğru cavab · keçid balı {result.passPercent}%
            </AppText>
            <AppText variant="h3" style={{ color: tone.text }}>
              {result.passed ? 'Təbriklər, imtahanı keçdiniz!' : 'Keçid balı toplanmadı.'}
            </AppText>
            {result.passed && result.certificateCode ? (
              <AppText variant="small" style={{ color: tone.text }}>
                Sertifikat kodu: <AppText variant="small" style={[styles.bold, { color: tone.text }]}>{result.certificateCode}</AppText>
              </AppText>
            ) : null}
            {result.passed ? (
              <Button onPress={() => navigation.navigate('MyCertificates')}>Sertifikatı gör</Button>
            ) : (
              <Button icon="refresh" onPress={retry}>
                Yenidən cəhd et
              </Button>
            )}
          </Card>
        ) : (
          list.map((question, index) => (
            <ExamQuestionCard
              key={question.id}
              index={index}
              questionText={question.questionText}
              options={question.options}
              selectedIndex={answers[question.id] ?? null}
              disabled={submitting}
              onSelect={optionIndex => setAnswers(current => ({ ...current, [question.id]: optionIndex }))}
            />
          ))
        )}
      </ScrollView>

      {!result ? (
        <View style={[styles.footer, { backgroundColor: app.surface, borderTopColor: app.border }]}>
          <AppText variant="small" tone="muted">
            {Object.keys(answers).length} / {list.length}
          </AppText>
          <Button style={styles.flex} fullWidth loading={submitting} onPress={submit}>
            {submitting ? 'Göndərilir…' : 'Təqdim et'}
          </Button>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  result: { gap: spacing.md },
  score: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 46 },
  bold: { fontFamily: fonts.bold },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, borderTopWidth: 1 },
});
