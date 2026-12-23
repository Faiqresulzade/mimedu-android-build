import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { StackActions } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { examsApi, fileUrl } from '../../api';
import { AppText, Button, Card, Chip, ErrorNote, Input, Select, Spinner, SwitchRow } from '../../components/ui';
import { BecomeAuthorPrompt } from '../../components/BecomeAuthorPrompt';
import { ExamImportCard } from '../../components/exam/ExamImportCard';
import { ExamQuestionForm } from '../../components/exam/ExamQuestionForm';
import { MathText } from '../../components/MathText';
import { ScreenScroll } from '../../components/ScreenScroll';
import { SellerGate } from '../../components/SellerGate';
import { SubjectSelect } from '../../components/SubjectSelect';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useAuth } from '../../hooks/useAuth';
import { useSellerState } from '../../hooks/useSellerState';
import { confirm } from '../../lib/confirm';
import { hasMath } from '../../lib/math';
import { ANSWER_FORMAT, answerError, isOpen, KIND_LABELS } from '../../lib/openAnswer';
import { queryKeys } from '../../lib/queryKeys';
import { optionalGradeSelect, parseDecimal } from '../../lib/selectOptions';
import {
  countQuestions,
  draftFrom,
  emptyDraft,
  isUnanswered,
  letter,
  loadDraft,
  questionNumbers,
  storeDraft,
  toSections,
  type DraftQuestion,
  type ExamDraft,
  type QuestionContent,
} from '../../lib/teacherExamDraft';
import { toast } from '../../lib/toast';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { RootStackScreenProps } from '../../navigation/types';

const AUDIENCE = [
  {
    value: true,
    title: 'Yalnız öz sinfim üçün',
    hint: 'Dərhal hazır olur. Şagird kodla girir, hesab açmır. Kataloqda görünmür.',
  },
  {
    value: false,
    title: 'Saytda hamı üçün',
    hint: 'Moderasiyadan sonra «Sınaqlar» bölməsində görünür. Sinfinizə də verə bilərsiniz.',
  },
];

type Props = RootStackScreenProps<'TeacherExamBuilder'>;

/** Yeni sınaq, nüsxə (`copyOf`) və redaktə (`id`). */
export function TeacherExamBuilderScreen(props: Props) {
  const { user, canPublishResources } = useAuth();
  if (!canPublishResources || !user) {
    return (
      <ScreenScroll>
        <BecomeAuthorPrompt />
      </ScreenScroll>
    );
  }
  return <Editor {...props} userId={user.id} />;
}

function Editor({ navigation, route, userId }: Props & { userId: string }) {
  const { app } = useAppTheme();
  const client = useQueryClient();
  const sellerState = useSellerState();
  const examId = route.params?.id;
  const copyOf = route.params?.copyOf;
  const draftId = examId ?? (copyOf ? `nusxe-${copyOf}` : 'yeni');

  const [draft, setDraft] = useState<ExamDraft>(emptyDraft);
  const [restored, setRestored] = useState(false);
  /** Sınağı işləyən var — suallar dəyişdirilmir. */
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sectionKey, setSectionKey] = useState(1);
  const [editing, setEditing] = useState<{ section: number; question: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const questionDirty = useRef(false);
  const saved = useRef(false);
  const touched = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const formY = useRef(0);

  useLayoutEffect(() => {
    navigation.setOptions({ title: examId ? 'Sınağı düzəlt' : 'Yeni sınaq' });
  }, [navigation, examId]);

  const load = useCallback(
    async (ignoreStored: boolean) => {
      const stored = ignoreStored ? null : await loadDraft(userId, draftId);
      const source = examId ?? copyOf;
      let next = stored ?? emptyDraft();
      let isLocked = false;
      if (source) {
        const content = await examsApi.content(source);
        isLocked = Boolean(examId) && content.attemptCount > 0;
        // Bu arada kimsə işləyibsə, saxlanmış sual dəyişiklikləri artıq göndərilə bilməz.
        if (!stored || isLocked) next = draftFrom(content, !examId);
      }
      touched.current = false;
      setDraft(next);
      setLocked(isLocked);
      setRestored(Boolean(stored) && !isLocked);
      setSectionKey(next.sections[0]?.key ?? 1);
      setEditing(null);
    },
    [userId, draftId, examId, copyOf],
  );

  useEffect(() => {
    load(false)
      .catch(err => setLoadError(apiErrorMessage(err, 'Sınaq açılmadı.')))
      .finally(() => setLoading(false));
  }, [load]);

  // Hər dəyişiklik qaralamaya yazılır — tətbiq bağlansa da itmir.
  useEffect(() => {
    if (loading || saved.current || !touched.current) return;
    storeDraft(userId, draftId, draft);
  }, [draft, loading, userId, draftId]);

  const change = useCallback((patch: Partial<ExamDraft> | ((current: ExamDraft) => ExamDraft)) => {
    touched.current = true;
    setDraft(current => (typeof patch === 'function' ? patch(current) : { ...current, ...patch }));
  }, []);

  const onDirtyChange = useCallback((dirty: boolean) => {
    questionDirty.current = dirty;
  }, []);

  const total = countQuestions(draft);
  const section = draft.sections.find(item => item.key === sectionKey) ?? draft.sections[0];
  const editingQuestion = useMemo(
    () =>
      editing
        ? draft.sections
            .find(item => item.key === editing.section)
            ?.questions.find(item => item.key === editing.question) ?? null
        : null,
    // Burada yalnız hansı sualın açıldığı vacibdir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editing],
  );

  const changeQuestions = (
    key: number,
    update: (questions: ExamDraft['sections'][number]['questions']) => ExamDraft['sections'][number]['questions'],
  ) =>
    change(current => ({
      ...current,
      sections: current.sections.map(item =>
        item.key === key ? { ...item, questions: update(item.questions) } : item,
      ),
    }));

  function saveQuestion(content: QuestionContent) {
    if (editing) {
      changeQuestions(editing.section, questions =>
        questions.map(question => (question.key === editing.question ? { ...content, key: question.key } : question)),
      );
      toast('Sual dəyişdirildi.', 'success');
      setEditing(null);
      return;
    }
    const key = draft.nextKey;
    change(current => ({ ...current, nextKey: key + 1 }));
    changeQuestions(section.key, questions => [...questions, { ...content, key }]);
    toast(`Sual əlavə edildi (cəmi ${total + 1}).`, 'success');
  }

  function addImported(items: Omit<DraftQuestion, 'key'>[]) {
    change(current => ({
      ...current,
      nextKey: current.nextKey + items.length,
      sections: current.sections.map(item =>
        item.key === section.key
          ? {
              ...item,
              questions: [
                ...item.questions,
                ...items.map((question, index) => ({ ...question, key: current.nextKey + index })),
              ],
            }
          : item,
      ),
    }));
  }

  const patchQuestion = (sectionId: number, questionId: number, patch: Partial<DraftQuestion>) =>
    changeQuestions(sectionId, questions =>
      questions.map(question => (question.key === questionId ? { ...question, ...patch } : question)),
    );

  async function editQuestion(sectionId: number, questionId: number) {
    if (questionDirty.current && !(await confirm('Yarımçıq sual var', 'Formada yazdığınız sual itəcək.', 'Davam et')))
      return;
    setSectionKey(sectionId);
    setEditing({ section: sectionId, question: questionId });
    scroll.current?.scrollTo({ y: formY.current, animated: true });
  }

  async function removeQuestion(sectionId: number, questionId: number) {
    if (!(await confirm('Sual silinsin?', 'Bu sual sınaqdan çıxarılacaq.', 'Sil'))) return;
    if (editing?.question === questionId) setEditing(null);
    changeQuestions(sectionId, questions => questions.filter(question => question.key !== questionId));
  }

  const moveQuestion = (sectionId: number, index: number, step: number) =>
    changeQuestions(sectionId, current => {
      const questions = [...current];
      [questions[index], questions[index + step]] = [questions[index + step], questions[index]];
      return questions;
    });

  function addSection() {
    const key = draft.nextKey;
    change(current => ({
      ...current,
      nextKey: key + 1,
      sections: [...current.sections, { key, subject: '', questions: [] }],
    }));
    setSectionKey(key);
    setEditing(null);
  }

  async function removeSection() {
    if (section.questions.length && !(await confirm('Bölmə silinsin?', 'Sualları da silinəcək.', 'Sil'))) return;
    const rest = draft.sections.filter(item => item.key !== section.key);
    change({ sections: rest });
    setSectionKey(rest[0].key);
    setEditing(null);
  }

  async function discard() {
    if (!(await confirm('Qaralama silinsin?', 'Yazdıqlarınız silinəcək və əvvəldən başlayacaqsınız.', 'Sil'))) return;
    storeDraft(userId, draftId, null);
    setLoading(true);
    load(true)
      .catch(err => setLoadError(apiErrorMessage(err, 'Sınaq açılmadı.')))
      .finally(() => setLoading(false));
  }

  async function save() {
    const duration = Number(draft.durationMinutes);
    const pass = Number(draft.passPercent);
    const price = parseDecimal(draft.price);
    const paid = draft.isPaid && !draft.isPrivate;

    if (draft.name.trim().length < 3) return setError('Sınağın adını yazın.');
    if (!draft.subject.trim()) return setError('Fənni seçin.');
    if (!Number.isInteger(duration) || duration < 1 || duration > 600) return setError('Vaxt 1–600 dəqiqə olmalıdır.');
    if (!Number.isInteger(pass) || pass < 1 || pass > 100) return setError('Keçid balı 1–100% olmalıdır.');
    if (draft.isPrivate === null) return setError('Sınağın kim üçün olduğunu seçin.');
    if (paid && sellerState !== 'Approved' && sellerState !== 'loading')
      return setError('Ödənişli satış üçün əvvəlcə müəllim təsdiqindən keçin və ya sınağı pulsuz edin.');
    if (paid && !(price > 0)) return setError('Ödənişli sınağın qiymətini yazın.');
    if (total === 0) return setError('Ən azı bir sual əlavə edin.');
    if (questionDirty.current && !locked)
      return setError('Yazdığınız sual hələ siyahıya düşməyib. «Sualı əlavə et» basın və ya formanı təmizləyin.');

    if (!locked) {
      const unanswered = questionNumbers(draft, isUnanswered);
      if (unanswered.length)
        return setError(`Bu suallarda düzgün cavabı seçin (variantın üstünə toxunun): ${unanswered.join(', ')}.`);
      const noImage = questionNumbers(draft, question => Boolean(question.needsImage));
      if (
        noImage.length &&
        !(await confirm(
          'Şəkil çatmır',
          `Bu suallarda şəkil çatmır: ${noImage.join(', ')}. Yenə də saxlanılsın?`,
          'Saxla',
        ))
      )
        return;
    }

    const meta = {
      name: draft.name.trim(),
      description: draft.description.trim() || `${draft.subject.trim()} üzrə sınaq.`,
      subject: draft.subject.trim(),
      grade: draft.grade,
      durationMinutes: duration,
      passPercent: pass,
      isPrivate: draft.isPrivate,
      isPaid: paid,
      price: paid ? price : 0,
    };

    setSaving(true);
    setError(null);
    try {
      let id = examId;
      if (id) {
        if (!locked) await examsApi.saveSections(id, { sections: toSections(draft) });
        await examsApi.update(id, meta);
      } else {
        id = (await examsApi.create({ ...meta, sections: toSections(draft) })).id;
      }
      saved.current = true;
      storeDraft(userId, draftId, null);
      client.invalidateQueries({ queryKey: ['exams'] });
      client.removeQueries({ queryKey: queryKeys.examContent(id) });
      toast(
        draft.isPrivate
          ? 'Sınaq hazırdır. İndi sinfinizi əlavə edin.'
          : locked
          ? 'Yadda saxlanıldı.'
          : 'Sınaq moderasiyaya göndərildi.',
        'success',
      );
      if (examId) navigation.goBack();
      else navigation.dispatch(StackActions.replace('TeacherExamManage', { id }));
    } catch (err) {
      setError(apiErrorMessage(err, 'Sınaq yadda saxlanmadı.'));
      setSaving(false);
    }
  }

  if (loading) return <Spinner />;
  if (loadError) {
    return (
      <ScreenScroll>
        <ErrorNote message={loadError} />
      </ScreenScroll>
    );
  }

  let number = 0;

  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {restored ? (
        <View style={[styles.note, { backgroundColor: app.chipBg }]}>
          <AppText variant="small">Yarımçıq qalan qaralamanız açıldı.</AppText>
          <Button size="sm" variant="ghost" onPress={discard}>
            Sil, əvvəldən başla
          </Button>
        </View>
      ) : null}
      {locked ? (
        <View style={[styles.note, { backgroundColor: app.chipBg }]}>
          <AppText variant="small">
            Bu sınağı işləyənlər var, ona görə sualları dəyişmək olmur. Nüsxəsini çıxarıb onu düzəldə bilərsiniz.
          </AppText>
          <Button
            size="sm"
            variant="secondary"
            onPress={() => navigation.dispatch(StackActions.replace('TeacherExamBuilder', { copyOf: examId }))}
          >
            Nüsxəsini çıxar
          </Button>
        </View>
      ) : null}

      <Card style={styles.card}>
        <Input
          label="Sınağın adı"
          maxLength={200}
          value={draft.name}
          onChangeText={name => change({ name })}
          placeholder="KSQ-2, turşular və əsaslar"
        />
        <SubjectSelect label="Fənn" value={draft.subject} onChange={subject => change({ subject })} />
        <Select label="Sinif" value={draft.grade} options={optionalGradeSelect} onChange={grade => change({ grade })} />
        <View style={styles.split}>
          <View style={styles.flex}>
            <Input
              label="Vaxt (dəqiqə)"
              keyboardType="number-pad"
              value={draft.durationMinutes}
              onChangeText={durationMinutes => change({ durationMinutes })}
            />
          </View>
          <View style={styles.flex}>
            <Input
              label="Keçid balı (%)"
              keyboardType="number-pad"
              value={draft.passPercent}
              onChangeText={passPercent => change({ passPercent })}
            />
          </View>
        </View>

        <View accessibilityRole="radiogroup" style={styles.gap}>
          <AppText variant="label" style={{ color: app.textSecondary }}>
            Kim üçündür?
          </AppText>
          {AUDIENCE.map(option => {
            const active = draft.isPrivate === option.value;
            return (
              <Pressable
                key={option.title}
                onPress={() => change({ isPrivate: option.value })}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                accessibilityLabel={`${option.title}. ${option.hint}`}
                style={[
                  styles.audience,
                  active
                    ? { borderColor: app.primary, backgroundColor: app.chipBg }
                    : { borderColor: app.border, backgroundColor: app.surface },
                ]}
              >
                <AppText variant="label" tone="heading">
                  {option.title}
                </AppText>
                <AppText variant="small" tone="muted">
                  {option.hint}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {draft.isPrivate === false ? (
          <>
            <Input
              label="Təsvir (istəyə bağlı)"
              multiline
              maxLength={2000}
              value={draft.description}
              onChangeText={description => change({ description })}
              placeholder="Hansı mövzuları əhatə edir?"
            />
            <SwitchRow label="Ödənişli sınaq" value={draft.isPaid} onChange={isPaid => change({ isPaid })} />
            {draft.isPaid ? <SellerGate state={sellerState} /> : null}
            {draft.isPaid ? (
              <Input
                label="Qiymət (₼)"
                keyboardType="decimal-pad"
                value={draft.price}
                onChangeText={price => change({ price })}
                hint="Satışın 80%-i sizə hesablanır (vergi tutulur), 20%-i platformaya gedir."
              />
            ) : null}
          </>
        ) : null}
      </Card>

      {!locked ? (
        <>
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <AppText variant="h3">Bölmələr</AppText>
              <Button variant="secondary" size="sm" icon="plus" onPress={addSection}>
                Bölmə
              </Button>
            </View>
            <AppText variant="small" tone="muted">
              Sınaq bir fəndəndirsə, bölmə əlavə etməyə ehtiyac yoxdur.
            </AppText>
            {draft.sections.length > 1 ? (
              <>
                <View style={styles.wrap}>
                  {draft.sections.map((item, index) => (
                    <Chip
                      key={item.key}
                      active={item.key === section.key}
                      onPress={() => {
                        setSectionKey(item.key);
                        setEditing(null);
                      }}
                    >
                      {`${item.subject || (index === 0 && draft.subject) || `Bölmə ${index + 1}`} (${
                        item.questions.length
                      })`}
                    </Chip>
                  ))}
                </View>
                <SubjectSelect
                  key={section.key}
                  label="Bölmənin fənni"
                  value={section.subject}
                  onChange={subject =>
                    change(current => ({
                      ...current,
                      sections: current.sections.map(item => (item.key === section.key ? { ...item, subject } : item)),
                    }))
                  }
                />
                <Button size="sm" variant="danger" onPress={removeSection}>
                  Bölməni sil
                </Button>
              </>
            ) : null}
          </Card>

          <ExamImportCard onImport={addImported} />
          <AppText variant="caption" tone="muted">
            Açıq sualı (məsələ, seçim, uyğunluq) burada fayldan oxutmaq olar. Əllə qurmaq üçün mimedu.az saytına daxil
            olun.
          </AppText>

          <View
            onLayout={event => {
              formY.current = event.nativeEvent.layout.y;
            }}
          >
            <ExamQuestionForm
              title={
                editing
                  ? 'Sualı düzəlt'
                  : draft.sections.length > 1
                  ? `Yeni sual — ${section.subject || draft.subject || 'bölmə'}`
                  : 'Yeni sual'
              }
              editing={editingQuestion}
              onSave={saveQuestion}
              onCancelEdit={() => setEditing(null)}
              onDirtyChange={onDirtyChange}
            />
          </View>
        </>
      ) : null}

      {total > 0 ? (
        <Card style={styles.card}>
          <AppText variant="h3">Suallar ({total})</AppText>
          {draft.sections
            .filter(item => item.questions.length > 0)
            .map(item => (
              <View key={item.key} style={styles.gap}>
                {draft.sections.length > 1 ? (
                  <AppText variant="label" style={{ color: app.textSecondary }}>
                    {item.subject || draft.subject}
                  </AppText>
                ) : null}
                {item.questions.map((question, index) => (
                  <View key={question.key} style={[styles.question, { backgroundColor: app.chipBg }]}>
                    <View style={styles.questionHead}>
                      <AppText style={[styles.number, { color: app.primary }]}>{++number}.</AppText>
                      <View style={styles.flex}>
                        {question.questionText ? <MathText text={question.questionText} fontSize={14} /> : null}
                      </View>
                    </View>
                    {question.image ? (
                      <Image
                        source={{ uri: fileUrl(question.image.url) }}
                        style={[styles.thumb, { borderColor: app.border }]}
                        resizeMode="contain"
                      />
                    ) : null}
                    {question.needsImage ? (
                      <AppText variant="small" style={styles.warn}>
                        Bu sualın şəkli var. «Düzəlt» basıb əlavə edin.
                      </AppText>
                    ) : null}
                    {isOpen(question.kind) ? (
                      <Input
                        label={`${KIND_LABELS[question.kind]}: düzgün cavab${
                          question.orderMatters ? ' (sırası vacibdir)' : ''
                        }`}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={200}
                        editable={!locked}
                        placeholder={`məs. ${ANSWER_FORMAT[question.kind]}`}
                        value={question.correctAnswer ?? ''}
                        onChangeText={correctAnswer => patchQuestion(item.key, question.key, { correctAnswer })}
                        error={answerError(question.kind, question.correctAnswer ?? '') ?? undefined}
                      />
                    ) : null}
                    {!isOpen(question.kind) && question.correctOptionIndex < 0 ? (
                      <AppText variant="small" style={styles.warn}>
                        Düzgün cavabın üstünə toxunun:
                      </AppText>
                    ) : null}
                    {question.options.map((option, optionIndex) => {
                      const correct = optionIndex === question.correctOptionIndex;
                      return (
                        <Pressable
                          key={optionIndex}
                          disabled={locked}
                          onPress={() => patchQuestion(item.key, question.key, { correctOptionIndex: optionIndex })}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: correct }}
                          accessibilityLabel={`${letter(optionIndex)}) ${option}`}
                          style={styles.option}
                        >
                          <AppText
                            variant="small"
                            style={correct ? { color: palette.free.text, fontFamily: fonts.semibold } : undefined}
                          >
                            {letter(optionIndex)}) {hasMath(option) ? '' : option}
                            {correct ? ' ✓' : ''}
                          </AppText>
                          {hasMath(option) ? (
                            <View style={styles.flex}>
                              <MathText text={option} fontSize={14} />
                            </View>
                          ) : null}
                        </Pressable>
                      );
                    })}
                    {!locked ? (
                      <View style={styles.wrap}>
                        {/* Formada yalnız variantlı sual düzəlir; açığın cavabı yuxarıda yazılır. */}
                        {!isOpen(question.kind) ? (
                          <Button size="sm" variant="secondary" onPress={() => editQuestion(item.key, question.key)}>
                            Düzəlt
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="ghost"
                          accessibilityLabel="Yuxarı"
                          disabled={index === 0}
                          onPress={() => moveQuestion(item.key, index, -1)}
                        >
                          ↑
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          accessibilityLabel="Aşağı"
                          disabled={index === item.questions.length - 1}
                          onPress={() => moveQuestion(item.key, index, 1)}
                        >
                          ↓
                        </Button>
                        <Button size="sm" variant="danger" onPress={() => removeQuestion(item.key, question.key)}>
                          Sil
                        </Button>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            ))}
        </Card>
      ) : null}

      <ErrorNote message={error} />
      <Button fullWidth loading={saving} onPress={save}>
        {saving ? 'Saxlanılır…' : examId ? 'Yadda saxla' : draft.isPrivate ? 'Sınağı hazırla' : 'Sınağı saxla'}
      </Button>
      <AppText variant="caption" tone="faint">
        Yazdıqlarınız bu telefonda qaralama kimi saxlanılır — sonra davam edə bilərsiniz.
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  card: { gap: spacing.lg },
  gap: { gap: spacing.sm },
  note: { borderRadius: radius.md, padding: spacing.lg, gap: spacing.sm, alignItems: 'flex-start' },
  split: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  audience: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12, gap: 2 },
  question: { borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  questionHead: { flexDirection: 'row', gap: spacing.sm },
  number: { fontFamily: fonts.bold, fontSize: 14 },
  warn: { color: palette.paid.text, fontFamily: fonts.semibold },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 36 },
  thumb: { width: '100%', height: 120, borderRadius: radius.sm, borderWidth: 1, backgroundColor: '#fff' },
});
