import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { examsApi, fileUrl } from '../../api';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useFormulaTools } from '../../hooks/useFormulaTools';
import { hasMath } from '../../lib/math';
import { pickImages, takePhoto } from '../../lib/pickImages';
import { letter, type QuestionContent } from '../../lib/teacherExamDraft';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { MathText } from '../MathText';
import { AppText, Button, Card, ErrorNote, Input } from '../ui';

const MAX_OPTIONS = 5;
const EMPTY = { text: '', options: ['', '', '', ''], correct: null as number | null, image: null as QuestionContent['image'] };

interface Props {
  title: string;
  /** Doludursa mövcud sual düzəldilir. */
  editing: QuestionContent | null;
  onSave: (question: QuestionContent) => void;
  onCancelEdit: () => void;
  /** Yarımçıq sual varmı — sınaq saxlanmazdan əvvəl xəbərdarlıq üçün. */
  onDirtyChange: (dirty: boolean) => void;
}

export function ExamQuestionForm({ title, editing, onSave, onCancelEdit, onDirtyChange }: Props) {
  const { app } = useAppTheme();
  const tools = useFormulaTools();
  const [state, setState] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    tools.reset();
    setError(null);
    setState(
      editing
        ? {
            text: editing.questionText,
            options: [...editing.options, ...EMPTY.options].slice(0, Math.max(4, editing.options.length)),
            correct: editing.correctOptionIndex,
            image: editing.image,
          }
        : EMPTY,
    );
    // Yalnız başqa suala keçəndə.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const dirty = Boolean(state.text.trim() || state.image || state.options.some(option => option.trim()));
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  async function addImage(source: 'camera' | 'gallery') {
    const [file] = source === 'camera' ? await takePhoto() : await pickImages(1);
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const image = await examsApi.uploadImage(file);
      setState(current => ({ ...current, image: { path: image.imagePath, url: image.imageUrl } }));
    } catch (err) {
      setError(apiErrorMessage(err, 'Şəkil yüklənmədi.'));
    } finally {
      setUploading(false);
    }
  }

  function save() {
    const text = tools.convert('question', state.text.trim());
    if (!text && !state.image) return setError('Sualı yazın və ya şəkil əlavə edin.');
    const filled = state.options
      .map((option, index) => ({ text: tools.convert(`option-${index}`, option.trim()), index }))
      .filter(option => option.text);
    if (filled.length < 2) return setError('Ən azı iki variant yazın.');
    const correctOptionIndex = filled.findIndex(option => option.index === state.correct);
    if (correctOptionIndex < 0) return setError('Düzgün cavabı işarələyin: variantın yanındakı hərfə toxunun.');

    onSave({ questionText: text, image: state.image, options: filled.map(option => option.text), correctOptionIndex });
    tools.reset();
    setState(EMPTY);
    setError(null);
  }

  return (
    <Card style={styles.card}>
      <AppText variant="h3">{title}</AppText>
      {tools.toolbar}
      <Input
        label="Sual"
        multiline
        maxLength={2000}
        placeholder="Məs. H2O molekulunda neçə atom var?"
        hint="H2O, CO2 kimi yazın — indeks özü düşəcək. Başqa yerdə x₂ və ya x² basın, rəqəmi yazın, sonra düyməni yenidən basın."
        {...tools.bind('question', state.text, text => setState(current => ({ ...current, text })))}
      />
      {hasMath(state.text) ? <MathText text={state.text} /> : null}

      {state.image ? (
        <Image
          source={{ uri: fileUrl(state.image.url) }}
          style={[styles.image, { borderColor: app.border }]}
          resizeMode="contain"
          accessibilityLabel="Sualın şəkli"
        />
      ) : null}
      <View style={styles.row}>
        <Button size="sm" variant="secondary" icon="image-plus" loading={uploading} onPress={() => addImage('gallery')}>
          {state.image ? 'Şəkli dəyiş' : 'Şəkil'}
        </Button>
        <Button size="sm" variant="secondary" icon="camera" disabled={uploading} onPress={() => addImage('camera')}>
          Kamera
        </Button>
        {state.image ? (
          <Button size="sm" variant="ghost" onPress={() => setState(current => ({ ...current, image: null }))}>
            Şəkli sil
          </Button>
        ) : null}
      </View>

      <AppText variant="label" style={{ color: app.textSecondary }}>
        Variantlar — düzgün cavabın hərfinə toxunun
      </AppText>
      {state.options.map((option, index) => {
        const correct = state.correct === index;
        return (
          <View key={index} style={styles.option}>
            <Pressable
              onPress={() => setState(current => ({ ...current, correct: index }))}
              accessibilityRole="radio"
              accessibilityState={{ checked: correct }}
              accessibilityLabel={`${letter(index)} düzgün cavabdır`}
              style={[
                styles.letter,
                correct
                  ? { borderColor: palette.free.text, backgroundColor: palette.free.bg }
                  : { borderColor: app.border, backgroundColor: app.surface },
              ]}
            >
              <AppText style={[styles.letterText, { color: correct ? palette.free.text : app.textSecondary }]}>
                {letter(index)}
              </AppText>
            </Pressable>
            <View style={styles.optionField}>
              <Input
                accessibilityLabel={`Variant ${letter(index)}`}
                {...tools.bind(`option-${index}`, option, value =>
                  setState(current => ({
                    ...current,
                    options: current.options.map((item, i) => (i === index ? value : item)),
                  })),
                )}
              />
              {hasMath(option) ? <MathText text={option} /> : null}
            </View>
          </View>
        );
      })}
      {state.options.length < MAX_OPTIONS ? (
        <Button
          size="sm"
          variant="ghost"
          icon="plus"
          onPress={() => setState(current => ({ ...current, options: [...current.options, ''] }))}
        >
          {`${letter(state.options.length)} variantı`}
        </Button>
      ) : null}

      <ErrorNote message={error} />
      <View style={styles.row}>
        <Button variant="secondary" disabled={uploading} onPress={save}>
          {editing ? 'Dəyişikliyi saxla' : 'Sualı əlavə et'}
        </Button>
        {editing ? (
          <Button variant="ghost" onPress={onCancelEdit}>
            İmtina
          </Button>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  optionField: { flex: 1, gap: 4 },
  image: { width: '100%', height: 180, borderRadius: radius.md, borderWidth: 1, backgroundColor: '#fff' },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  letter: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontFamily: fonts.bold, fontSize: 15 },
});
