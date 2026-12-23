import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Alert, AppState, ScrollView, StyleSheet, View } from 'react-native';
import { StackActions, usePreventRemove } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import HapticFeedback from 'react-native-haptic-feedback';
import { ApiError, examsApi } from '../../api';
import { AppText, Button } from '../../components/ui';
import { ExamQuestionCard } from '../../components/exam/ExamQuestionCard';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { formatCountdown, useExamCountdown } from '../../hooks/useExamCountdown';
import { clearExamDraft, loadExamDraft, saveExamDraft, type ExamDraft } from '../../lib/examDraft';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { ExamRun } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

/** Sayğac bu həddin altına düşəndə qırmızı göstərilir. */
const WARNING_SECONDS = 60;

const countAnswered = (answers: ExamDraft) => Object.values(answers).filter(value => value !== '').length;

export function ExamRunScreen({ navigation, route }: RootStackScreenProps<'ExamRun'>) {
  const { id } = route.params;
  const { app } = useAppTheme();
  const client = useQueryClient();

  const [run, setRun] = useState<ExamRun | null>(null);
  const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [answers, setAnswers] = useState<ExamDraft>({});
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  // `start` idempotentdir — eyni cəhd qayıdır, vaxt sıfırlanmır. Sayğac cavabdan qurulur.
  const sync = useCallback(async () => {
    try {
      const data = await examsApi.start(id);
      setRun(data);
      setSyncedAt(Date.now());
      setError(null);
      return data;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await sync();
      if (data && !cancelled) {
        const draft = await loadExamDraft(data.attemptId);
        if (!cancelled) setAnswers(current => ({ ...draft, ...current }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sync]);

  // Arxa plandan qayıdanda sayğacı serverdən yenilə.
  useEffect(() => {
    let previous = AppState.currentState;
    const subscription = AppState.addEventListener('change', next => {
      if (previous.match(/inactive|background/) && next === 'active' && !submittedRef.current) {
        sync();
      }
      previous = next;
    });
    return () => subscription.remove();
  }, [sync]);

  const select = useCallback(
    (questionId: string, value: number | string) => {
      setAnswers(current => {
        const next = { ...current, [questionId]: value };
        if (run) saveExamDraft(run.attemptId, next);
        return next;
      });
      if (typeof value === 'number') HapticFeedback.trigger('selection');
    },
    [run],
  );

  const submit = useCallback(
    async (auto: boolean) => {
      if (!run || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);

      try {
        const payload = run.sections
          .flatMap(section => section.questions)
          .map(question => {
            const value = answersRef.current[question.id];
            // Cavabsız sual üçün null — backend səhv sayır.
            return typeof value === 'string'
              ? {
                  questionId: question.id,
                  selectedIndex: null,
                  answerText: value,
                }
              : { questionId: question.id, selectedIndex: value ?? null };
          });

        const result = await examsApi.submit(run.attemptId, payload);
        await clearExamDraft(run.attemptId);
        client.setQueryData(queryKeys.examResult(result.attemptId), result);
        client.invalidateQueries({ queryKey: queryKeys.exam(id) });
        client.invalidateQueries({ queryKey: queryKeys.myCertificates });
        if (auto) toast('Vaxt bitdi — cavablar göndərildi.');
        HapticFeedback.trigger('notificationSuccess');
        navigation.dispatch(StackActions.replace('ExamResult', { attemptId: result.attemptId }));
      } catch (err) {
        // Cəhd artıq bağlanıbsa (vaxt server tərəfdə bitib) — nəticəyə keç.
        if (err instanceof ApiError && (err.status === 409 || err.status === 400) && auto) {
          navigation.dispatch(StackActions.replace('ExamResult', { attemptId: run.attemptId }));
          return;
        }
        submittedRef.current = false;
        toast(apiErrorMessage(err, 'Cavablar göndərilmədi.'), 'error');
        setSubmitting(false);
      }
    },
    [run, client, id, navigation],
  );

  const handleExpire = useCallback(() => {
    submit(true);
  }, [submit]);

  const remaining = useExamCountdown(run?.remainingSeconds ?? null, syncedAt, handleExpire);

  // Cəhd zamanı geri düyməsi/jesti → təsdiq.
  usePreventRemove(Boolean(run) && !submittedRef.current && !submitting, ({ data }) => {
    Alert.alert(
      'Sınaqdan çıxılsın?',
      'Sayğac dayanmır — vaxt bitəndə cavablarınız avtomatik göndəriləcək. Seçimləriniz bu cihazda saxlanılır.',
      [
        { text: 'Qal', style: 'cancel' },
        {
          text: 'Çıx',
          style: 'destructive',
          onPress: () => navigation.dispatch(data.action),
        },
      ],
    );
  });

  useLayoutEffect(() => {
    if (run) navigation.setOptions({ title: run.examName });
  }, [navigation, run]);

  function confirmSubmit() {
    if (!run) return;
    const unanswered = run.questionCount - countAnswered(answers);
    Alert.alert(
      'Sınağı bitirmək?',
      unanswered > 0
        ? `${unanswered} sual cavabsızdır — cavablanmamış suallar səhv sayılacaq.`
        : 'Bütün suallar cavablandırılıb.',
      [
        { text: 'Ləğv et', style: 'cancel' },
        { text: 'Təqdim et', onPress: () => submit(false) },
      ],
    );
  }

  if (!run) {
    return (
      <ScrollView style={{ backgroundColor: app.background }} contentContainerStyle={styles.content}>
        <QueryState isLoading={loading} error={error} onRetry={sync} errorFallback="Sınaq açılmadı." />
      </ScrollView>
    );
  }

  const answeredCount = countAnswered(answers);
  const urgent = remaining <= WARNING_SECONDS;
  const sections = run.sections.slice().sort((a, b) => a.orderIndex - b.orderIndex);
  let questionNumber = 0;

  return (
    <View style={[styles.flex, { backgroundColor: app.background }]}>
      {/* Sayğac backend-in `remainingSeconds` dəyərindən qurulur, cihaz saatından yox. */}
      <View
        style={[
          styles.timerBar,
          urgent
            ? {
                backgroundColor: palette.danger.bg,
                borderBottomColor: palette.danger.text,
              }
            : { backgroundColor: app.surface, borderBottomColor: app.border },
        ]}
      >
        <AppText variant="small" style={{ color: app.textSecondary }}>
          {answeredCount} / {run.questionCount} cavablandı
        </AppText>
        <AppText
          accessibilityRole="timer"
          accessibilityLiveRegion={urgent ? 'assertive' : 'none'}
          accessibilityLabel={`Qalan vaxt ${formatCountdown(remaining)}`}
          style={[styles.timer, { color: urgent ? palette.danger.text : app.heading }]}
        >
          {formatCountdown(remaining)}
        </AppText>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText variant="small" tone="muted">
          {run.questionCount} sual · {run.durationMinutes} dəqiqə
        </AppText>
        {sections.map(section => (
          <View key={section.id} style={styles.section}>
            <AppText variant="h3" accessibilityRole="header">
              {section.subject}
            </AppText>
            {section.questions
              .slice()
              .sort((a, b) => a.orderIndex - b.orderIndex)
              .map(question => {
                const index = questionNumber++;
                return (
                  <ExamQuestionCard
                    key={question.id}
                    index={index}
                    questionText={question.questionText}
                    imageUrl={question.imageUrl}
                    options={question.options}
                    selectedIndex={typeof answers[question.id] === 'number' ? Number(answers[question.id]) : null}
                    open={{
                      kind: question.kind,
                      hint: question.answerHint,
                      orderMatters: question.orderMatters,
                      matchKeys: question.matchKeys,
                      text: typeof answers[question.id] === 'string' ? String(answers[question.id]) : '',
                      onChange: text => select(question.id, text),
                    }}
                    disabled={submitting}
                    onSelect={optionIndex => select(question.id, optionIndex)}
                  />
                );
              })}
          </View>
        ))}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: app.surface, borderTopColor: app.border }]}>
        <Button fullWidth icon="send" loading={submitting} onPress={confirmSubmit}>
          {submitting ? 'Göndərilir…' : 'Sınağı bitir və təqdim et'}
        </Button>
        {answeredCount < run.questionCount ? (
          <AppText variant="caption" tone="faint" align="center">
            Cavablanmamış suallar səhv sayılacaq.
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  timerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  timer: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
    fontVariant: ['tabular-nums'],
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  section: { gap: spacing.md },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderRadius: radius.sm,
  },
});
