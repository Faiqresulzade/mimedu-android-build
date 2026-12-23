import React, { useLayoutEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { examsApi } from '../../api';
import { AppText, Button, Card, ProgressBar, StatusBadge } from '../../components/ui';
import { CertificateDownloadButtons } from '../../components/CertificateDownloadButtons';
import { ExamQuestionCard } from '../../components/exam/ExamQuestionCard';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { formatCountdown } from '../../hooks/useExamCountdown';
import { queryKeys } from '../../lib/queryKeys';
import { fonts, palette, radius, spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

export function ExamResultScreen({ navigation, route }: RootStackScreenProps<'ExamResult'>) {
  const { attemptId } = route.params;
  const query = useQuery({
    queryKey: queryKeys.examResult(attemptId),
    queryFn: () => examsApi.result(attemptId),
  });
  const result = query.data;

  useLayoutEffect(() => {
    if (result) navigation.setOptions({ title: result.examName });
  }, [navigation, result]);

  if (!result) {
    return (
      <ScreenScroll>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="Nəticə tapılmadı."
        />
      </ScreenScroll>
    );
  }

  const expired = result.status === 'Expired';
  const scoreColor = result.passed ? palette.free.text : palette.danger.text;
  let questionNumber = 0;

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <Card
        style={[
          styles.card,
          {
            borderColor: result.passed ? palette.free.text : expired ? palette.danger.text : palette.brand.border,
          },
        ]}
      >
        <View style={styles.head}>
          <View style={styles.flex}>
            <AppText style={[styles.score, { color: scoreColor }]}>{result.scorePercent}%</AppText>
            <AppText variant="small" tone="muted">
              {result.correctCount} / {result.questionCount} doğru cavab · keçid balı {result.passPercent}%
            </AppText>
          </View>
          <StatusBadge tone={result.passed ? 'free' : 'danger'}>
            {expired ? 'Vaxt bitdi' : result.passed ? 'Keçdiniz' : 'Keçmədiniz'}
          </StatusBadge>
        </View>
        <AppText variant="caption" tone="faint">
          Sərf olunan vaxt: {formatCountdown(result.elapsedSeconds)}
        </AppText>

        {result.certificateCode ? (
          <View style={styles.certificate}>
            <AppText variant="small" style={{ color: palette.free.text }}>
              Sertifikat kodunuz:{' '}
              <AppText variant="small" style={[styles.bold, { color: palette.free.text }]}>
                {result.certificateCode}
              </AppText>
            </AppText>
            <CertificateDownloadButtons code={result.certificateCode} />
          </View>
        ) : null}
      </Card>

      <AppText variant="h2" accessibilityRole="header">
        Fənn üzrə nəticə
      </AppText>
      {result.sections.map(section => (
        <Card key={section.sectionId} style={styles.sectionCard}>
          <View style={styles.head}>
            <AppText variant="label" tone="heading" style={styles.flex}>
              {section.subject}
            </AppText>
            <AppText variant="small" tone="muted">
              {section.correctCount} / {section.questionCount} ·{' '}
              <AppText variant="small" tone="heading" style={styles.bold}>
                {section.scorePercent}%
              </AppText>
            </AppText>
          </View>
          <ProgressBar value={section.scorePercent} />
        </Card>
      ))}

      <AppText variant="h2" accessibilityRole="header">
        Cavab açarı
      </AppText>
      {result.sections.map(section => (
        <View key={section.sectionId} style={styles.section}>
          <AppText variant="h3">{section.subject}</AppText>
          {section.questions
            .slice()
            .sort((a, b) => a.orderIndex - b.orderIndex)
            .map(question => {
              const index = questionNumber++;
              return (
                <ExamQuestionCard
                  key={question.questionId}
                  index={index}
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
                  disabled
                />
              );
            })}
        </View>
      ))}

      <Button variant="secondary" onPress={() => navigation.navigate('Exams')}>
        Bütün sınaqlar
      </Button>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, borderWidth: 1.5 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  score: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 46 },
  bold: { fontFamily: fonts.bold },
  certificate: {
    backgroundColor: palette.free.bg,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionCard: { gap: spacing.sm },
  section: { gap: spacing.md },
});
