import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { resourcesApi } from '../../api';
import { AppText, Button, Card, Chip, EmptyState, ErrorNote, Input, Select } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { layout, fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { QuizMeta } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

interface DraftQuestion {
  id: number;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
}

export function TeacherQuizBuilderScreen({ navigation }: RootStackScreenProps<'TeacherQuizBuilder'>) {
  const { app } = useAppTheme();
  const client = useQueryClient();
  const resources = useQuery({ queryKey: queryKeys.myResources, queryFn: resourcesApi.mine });

  // Hər resursun quiz metadata-sı ayrıca çəkilir (toplu endpoint yoxdur).
  const withQuizIds = useMemo(
    () => (resources.data ?? []).filter(item => item.hasQuiz).map(item => item.id),
    [resources.data],
  );
  const metas = useQuery({
    queryKey: ['resources', 'mine', 'quizzes', withQuizIds],
    enabled: resources.isSuccess,
    queryFn: async () => {
      const settled = await Promise.allSettled(withQuizIds.map(id => resourcesApi.quizMeta(id)));
      const map: Record<string, QuizMeta> = {};
      settled.forEach(entry => {
        if (entry.status === 'fulfilled') map[entry.value.resourceId] = entry.value;
      });
      return map;
    },
  });
  const quizzes = metas.data ?? {};

  const [resourceId, setResourceId] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState(['', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const [passPercent, setPassPercent] = useState('70');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [nextId, setNextId] = useState(1);

  useEffect(() => {
    if (!resourceId && resources.data?.length) setResourceId(resources.data[0].id);
  }, [resources.data, resourceId]);

  const existingQuiz = quizzes[resourceId] ?? null;
  const existingList = Object.values(quizzes).sort((a, b) => a.resourceName.localeCompare(b.resourceName, 'az'));

  function addDraft() {
    const filled = options.map(option => option.trim()).filter(Boolean);
    if (questionText.trim().length < 5 || filled.length < 2) {
      setFormError('Sual və ən azı iki variant yazılmalıdır.');
      return;
    }
    if (correctIndex >= filled.length) {
      setFormError('Düzgün variant boş ola bilməz.');
      return;
    }
    setDrafts(current => [
      ...current,
      { id: nextId, questionText: questionText.trim(), options: filled, correctOptionIndex: correctIndex },
    ]);
    setNextId(id => id + 1);
    setQuestionText('');
    setOptions(['', '', '']);
    setCorrectIndex(0);
    setFormError(null);
  }

  async function publish(mode: 'append' | 'replace') {
    const pass = Number(passPercent);
    if (!resourceId) {
      setFormError('Əvvəlcə resurs seçin.');
      return;
    }
    if (drafts.length === 0) {
      setFormError('Ən azı bir sual əlavə edin.');
      return;
    }
    if (!(pass >= 1 && pass <= 100)) {
      setFormError('Keçid balı 1–100 arasında olmalıdır.');
      return;
    }
    setPublishing(true);
    try {
      await resourcesApi.saveQuiz(resourceId, {
        passPercent: pass,
        mode,
        questions: drafts.map(({ questionText: text, options: opts, correctOptionIndex }) => ({
          questionText: text,
          options: opts,
          correctOptionIndex,
        })),
      });
      client.invalidateQueries({ queryKey: queryKeys.myResources });
      client.invalidateQueries({ queryKey: queryKeys.resourceQuiz(resourceId) });
      setDrafts([]);
      setConfirmMode(false);
      setFormError(null);
      toast(mode === 'replace' ? 'İmtahan əvəz edildi.' : 'İmtahan dərc edildi.', 'success');
    } catch (err) {
      setFormError(apiErrorMessage(err, 'İmtahan yadda saxlanmadı.'));
    } finally {
      setPublishing(false);
    }
  }

  if (!resources.data) {
    return (
      <FormScreen>
        <QueryState isLoading={resources.isLoading} error={resources.error} onRetry={resources.refetch} errorFallback="Resurslar yüklənmədi." />
      </FormScreen>
    );
  }

  if (resources.data.length === 0) {
    return (
      <FormScreen>
        <EmptyState title="Əvvəlcə resurs yükləyin" text="İmtahan yalnız öz resurslarınıza əlavə edilə bilər." />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <AppText variant="small" tone="muted">
        Öz resurslarınıza imtahan əlavə edin. Keçid balını toplayan müəllim avtomatik sertifikat alır.
      </AppText>

      <Card style={styles.card}>
        <Select
          label="Resurs"
          value={resourceId}
          onChange={value => {
            setResourceId(value);
            setConfirmMode(false);
          }}
          options={resources.data.map(item => ({
            value: item.id,
            label: `${item.name}${quizzes[item.id] ? ' (imtahanı var)' : ''}`,
          }))}
        />
        {existingQuiz ? (
          <Notice
            tone="info"
            text={`Bu resursda artıq ${existingQuiz.questionCount} suallıq imtahan var (keçid balı ${existingQuiz.passPercent}%).`}
          />
        ) : null}
      </Card>

      <Card style={styles.card}>
        <AppText variant="h3">Sual əlavə et</AppText>
        <Input label="Sual mətni" value={questionText} onChangeText={setQuestionText} placeholder="1/2 + 1/4 neçəyə bərabərdir?" multiline />
        {options.map((option, index) => (
          <Input
            key={index}
            label={`Variant ${index + 1}${index === 2 ? ' (opsional)' : ''}`}
            value={option}
            onChangeText={value => setOptions(current => current.map((item, i) => (i === index ? value : item)))}
          />
        ))}
        <View style={styles.gap}>
          <AppText variant="label" style={{ color: app.textSecondary }}>
            Düzgün variant
          </AppText>
          <View style={styles.chips}>
            {options.map((_, index) => (
              <Chip key={index} active={correctIndex === index} onPress={() => setCorrectIndex(index)}>
                {`Variant ${index + 1}`}
              </Chip>
            ))}
          </View>
        </View>
        <ErrorNote message={formError} />
        <Button variant="secondary" icon="plus" onPress={addDraft}>
          Əlavə et
        </Button>
      </Card>

      {drafts.length > 0 ? (
        <Card style={styles.card}>
          <AppText variant="h3">Qaralama ({drafts.length} sual)</AppText>
          {drafts.map((draft, index) => (
            <View key={draft.id} style={[styles.draft, { backgroundColor: app.chipBg }]}>
              <View style={styles.badge}>
                <AppText style={[styles.badgeText, { color: app.primary }]}>{index + 1}</AppText>
              </View>
              <View style={styles.flex}>
                <AppText variant="bodyMedium" tone="heading">
                  {draft.questionText}
                </AppText>
                <AppText variant="caption" tone="muted">
                  Doğru: {draft.options[draft.correctOptionIndex]}
                </AppText>
              </View>
              <Button variant="danger" size="sm" onPress={() => setDrafts(current => current.filter(item => item.id !== draft.id))}>
                Sil
              </Button>
            </View>
          ))}
          <Input label="Keçid balı (%)" value={passPercent} onChangeText={setPassPercent} keyboardType="number-pad" />

          {confirmMode && existingQuiz ? (
            <View style={[styles.confirm, { backgroundColor: palette.paid.bg }]}>
              <AppText variant="label" style={{ color: palette.paid.text }}>
                Bu resursda artıq imtahan var
              </AppText>
              <AppText variant="small" style={{ color: palette.paid.text }}>
                Mövcud: {existingQuiz.questionCount} sual · Yeni: {drafts.length} sual. Köhnə sualları əvəz etmək, yoxsa
                üzərinə əlavə etmək istəyirsiniz?
              </AppText>
              <View style={styles.chips}>
                <Button size="sm" loading={publishing} onPress={() => publish('replace')}>
                  Əvəz et
                </Button>
                <Button size="sm" variant="secondary" disabled={publishing} onPress={() => publish('append')}>
                  Əlavə et
                </Button>
                <Button size="sm" variant="ghost" disabled={publishing} onPress={() => setConfirmMode(false)}>
                  İmtina
                </Button>
              </View>
            </View>
          ) : (
            <Button loading={publishing} onPress={() => (existingQuiz ? setConfirmMode(true) : publish('append'))}>
              {publishing ? 'Göndərilir…' : 'Dərc et'}
            </Button>
          )}
        </Card>
      ) : null}

      <View style={styles.gap}>
        <AppText variant="h3">Mövcud imtahanlarım</AppText>
        {existingList.length === 0 ? (
          <EmptyState title="Hələ imtahan yaratmamısınız" />
        ) : (
          <Card padded={false}>
            {existingList.map((quiz, index) => (
              <View key={quiz.id} style={[styles.row, index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]]}>
                <View style={styles.flex}>
                  <AppText variant="label" tone="heading">
                    {quiz.resourceName}
                  </AppText>
                  <AppText variant="small" tone="muted">
                    {quiz.questionCount} sual · keçid balı {quiz.passPercent}%
                  </AppText>
                </View>
                <Button variant="secondary" size="sm" onPress={() => navigation.navigate('Quiz', { resourceId: quiz.resourceId })}>
                  Önizləmə
                </Button>
              </View>
            ))}
          </Card>
        )}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  gap: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  draft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.md, padding: spacing.md },
  badge: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bold, fontSize: 12 },
  flex: { flex: 1, gap: 2 },
  confirm: { borderRadius: radius.md, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
});
