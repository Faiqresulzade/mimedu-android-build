import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { ksqApi, type UploadFile } from '../../../api';
import {
  AppText,
  Button,
  Card,
  Chip,
  ErrorNote,
  Input,
  SwitchRow,
} from '../../../components/ui';
import { FormScreen } from '../../../components/FormScreen';
import { OpenQuestionEditor } from '../../../components/ksq/OpenQuestionEditor';
import { QuotaNote } from '../../../components/ksq/QuotaNote';
import {
  StatusLines,
  type AiStatus,
  type StatusLine,
} from '../../../components/ksq/StatusLines';
import { BubbleRow } from '../../../components/ksq/BubbleRow';
import { useKsqTests } from '../../../hooks/useKsqTests';
import { apiErrorMessage } from '../../../hooks/useApiError';
import { AI_MAX_IMAGES, useKsqQuota } from '../../../hooks/useKsqQuota';
import { confirm } from '../../../lib/confirm';
import { DocxError, docxText, isDocx } from '../../../lib/docx';
import {
  applyKeyVariant,
  emptyOpenQuestion,
  resizeDraft,
} from '../../../lib/ksqAi';
import { pickDocx, pickImages, takePhoto } from '../../../lib/pickImages';
import {
  detectFormat,
  KSQ_CUSTOM,
  KSQ_MAX_CLOSED,
  KSQ_MAX_OPEN,
  KSQ_NEW_CLOSED_POINTS,
  KSQ_NEW_OPEN_POINTS,
  KSQ_PRESETS,
  KSQ_VARIANTS,
  keyReady,
  normalize,
  presetMatches,
  sum,
  type KsqFormat,
} from '../../../lib/ksq';
import { toast } from '../../../lib/toast';
import { fonts, palette, radius, spacing } from '../../../theme';
import { useAppTheme } from '../../../theme/useAppTheme';
import type {
  KsqLetter,
  KsqOpenQuestion,
  KsqTest,
  KsqVariant,
  SaveKsqTestRequest,
} from '../../../types';
import type { RootStackScreenProps } from '../../../navigation/types';

function emptyDraft(): SaveKsqTestRequest {
  const preset = KSQ_PRESETS[0];
  return {
    name: '',
    closedPoints: [...preset.closed],
    openPoints: [...preset.open],
    keyA: normalize([], preset.closed.length, null),
    keyB: normalize([], preset.closed.length, null),
    closedStandards: normalize([], preset.closed.length, ''),
    openStandards: normalize([], preset.open.length, ''),
    openQuestions: preset.open.map(emptyOpenQuestion),
    fenn: '',
    ksqNo: '',
  };
}

function toDraft(test: KsqTest): SaveKsqTestRequest {
  return {
    name: test.name,
    closedPoints: [...test.closedPoints],
    openPoints: [...test.openPoints],
    keyA: [...test.keyA],
    keyB: [...test.keyB],
    closedStandards: [...test.closedStandards],
    openStandards: [...test.openStandards],
    openQuestions: test.openQuestions.map(q => ({ ...q })),
    fenn: test.fenn,
    ksqNo: test.ksqNo,
  };
}

const aiErrorText = (error: unknown) =>
  error instanceof DocxError
    ? error.message
    : apiErrorMessage(error, 'Alınmadı, yenidən cəhd edin.');

function totalLine(draft: SaveKsqTestRequest): StatusLine {
  const total = sum(draft.closedPoints) + sum(draft.openPoints);
  return {
    text: `Ümumi bal: ${total}${
      total !== 100 ? ' (100 deyil — balları yoxlayın)' : ''
    }. Cavabları yoxlayıb "Açarı yadda saxla" düyməsini basın.`,
    warn: total !== 100,
  };
}

/** Sualın standartı ("1.1.2"). */
function StandardInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const { app } = useAppTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder="st."
      placeholderTextColor={app.faint}
      accessibilityLabel={label}
      maxLength={60}
      style={[
        styles.point,
        styles.standard,
        {
          borderColor: app.border,
          color: app.text,
          backgroundColor: app.surface,
        },
      ]}
    />
  );
}

/** Kiçik rəqəm sahəsi (sualın balı). */
function PointInput({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (raw: string) => void;
  label: string;
}) {
  const { app } = useAppTheme();
  return (
    <TextInput
      value={String(value)}
      onChangeText={onChange}
      keyboardType="number-pad"
      accessibilityLabel={label}
      maxLength={3}
      selectTextOnFocus
      style={[
        styles.point,
        {
          borderColor: app.border,
          color: app.text,
          backgroundColor: app.surface,
        },
      ]}
    />
  );
}

export function KsqKeyScreen({
  navigation,
  route,
}: RootStackScreenProps<'KsqKey'>) {
  const { app } = useAppTheme();
  const { tests, upsert, remove } = useKsqTests();
  const initial = tests.find(t => t.id === route.params?.testId) ?? null;

  const [testId, setTestId] = useState<string | null>(initial?.id ?? null);
  const [draft, setDraft] = useState<SaveKsqTestRequest>(() =>
    initial ? toDraft(initial) : emptyDraft(),
  );
  const [format, setFormat] = useState<KsqFormat>(() =>
    detectFormat(draft.closedPoints, draft.openPoints),
  );
  const [variant, setVariant] = useState<KsqVariant>('A');
  const [closedInput, setClosedInput] = useState(
    String(draft.closedPoints.length),
  );
  const [openInput, setOpenInput] = useState(String(draft.openPoints.length));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allClosed, setAllClosed] = useState('');
  const [allOpen, setAllOpen] = useState('');
  const [showStandards, setShowStandards] = useState(() =>
    draft.closedStandards.some(Boolean),
  );
  /** AI-ın həll edəndə əmin olmadığı suallar (variant üzrə, 0-dan indeks). */
  const [doubt, setDoubt] = useState<Record<KsqVariant, number[]>>({
    A: [],
    B: [],
  });
  /** Açıq sual redaktorlarını başqa açar yüklənəndə sıfırlamaq üçün. */
  const [editorKey, setEditorKey] = useState(0);
  const [keyStatus, setKeyStatus] = useState<AiStatus>(null);
  const [solveFiles, setSolveFiles] = useState<UploadFile[]>([]);
  const [solveStatus, setSolveStatus] = useState<AiStatus>(null);
  const { canUse, refresh: refreshQuota } = useKsqQuota();
  const aiBusy = Boolean(keyStatus?.busy || solveStatus?.busy);

  const closedCount = draft.closedPoints.length;
  const openCount = draft.openPoints.length;
  const key = variant === 'A' ? draft.keyA : draft.keyB;
  const totals = useMemo(
    () => ({ closed: sum(draft.closedPoints), open: sum(draft.openPoints) }),
    [draft],
  );
  const total = totals.closed + totals.open;

  usePreventRemove(dirty && !saving, ({ data }) => {
    Alert.alert(
      'Dəyişikliklər saxlanmayıb',
      'Yadda saxlanmamış dəyişikliklər itəcək. Çıxılsın?',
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

  function update(patch: Partial<SaveKsqTestRequest>) {
    setDraft(current => ({ ...current, ...patch }));
    setDirty(true);
  }

  /** Preset aktivdirsə və yeni ballar ona uyğun gəlmirsə, format avtomatik Sərbəst olur. */
  function applyPoints(closedPoints: number[], openPoints: number[]) {
    setDraft(current => ({
      ...resizeDraft(current, closedPoints.length, openPoints.length),
      closedPoints,
      openPoints,
    }));
    if (
      format !== KSQ_CUSTOM &&
      !presetMatches(format, closedPoints, openPoints)
    )
      setFormat(KSQ_CUSTOM);
    setDirty(true);
  }

  function selectPreset(index: number) {
    const preset = KSQ_PRESETS[index];
    setFormat(index);
    applyPoints([...preset.closed], [...preset.open]);
    setClosedInput(String(preset.closed.length));
    setOpenInput(String(preset.open.length));
  }

  function handleCount(
    raw: string,
    setRaw: (v: string) => void,
    min: number,
    max: number,
    apply: (n: number) => void,
  ) {
    const value = Number(raw);
    if (raw.trim() === '' || !Number.isFinite(value)) {
      setRaw(raw);
      return;
    }
    const count = Math.min(max, Math.max(min, Math.round(value)));
    setRaw(String(count));
    apply(count);
  }

  function setAnswer(index: number, letter: KsqLetter | null) {
    const field = variant === 'A' ? 'keyA' : 'keyB';
    setDraft(current => {
      const next = [...current[field]];
      next[index] = letter;
      return { ...current, [field]: next };
    });
    setDoubt(current => ({
      ...current,
      [variant]: current[variant].filter(i => i !== index),
    }));
    setDirty(true);
  }

  function setStandard(
    field: 'closedStandards' | 'openStandards',
    index: number,
    value: string,
  ) {
    setDraft(current => {
      const next = [...current[field]];
      next[index] = value;
      return { ...current, [field]: next };
    });
    setDirty(true);
  }

  function setOpenQuestion(index: number, patch: Partial<KsqOpenQuestion>) {
    setDraft(current => ({
      ...current,
      openQuestions: current.openQuestions.map((q, j) =>
        j === index ? { ...q, ...patch } : q,
      ),
    }));
    setDirty(true);
  }

  /** Sərbəst formatda: bütün qapalı / açıq suallara eyni bal. */
  function applyAll() {
    if (allClosed === '' && allOpen === '') return toast('Bal yazın.');
    const clamp = (raw: string) =>
      Math.max(0, Math.min(100, Math.round(Number(raw) || 0)));
    applyPoints(
      allClosed === ''
        ? draft.closedPoints
        : draft.closedPoints.map(() => clamp(allClosed)),
      allOpen === ''
        ? draft.openPoints
        : draft.openPoints.map(() => clamp(allOpen)),
    );
    toast(
      'Ballar tətbiq olundu — lazım olan sualları ayrıca dəyişə bilərsiniz.',
    );
  }

  /**
   * AI-dan gələn açar saxlanmış, açarı dolu testin üstünə yazılmır — yeni test başlanır.
   * İstifadəçi imtina etsə null.
   */
  async function baseForImport(): Promise<SaveKsqTestRequest | null> {
    if (
      dirty &&
      !(await confirm(
        'Dəyişikliklər saxlanmayıb',
        'Yadda saxlanmamış dəyişikliklər itə bilər.',
        'Davam et',
      ))
    ) {
      return null;
    }
    return testId && (draft.keyA.some(Boolean) || draft.keyB.some(Boolean))
      ? emptyDraft()
      : draft;
  }

  function applyImported(
    base: SaveKsqTestRequest,
    next: SaveKsqTestRequest,
    nextVariant: KsqVariant,
  ) {
    if (base !== draft) setTestId(null);
    setDraft(next);
    setFormat(detectFormat(next.closedPoints, next.openPoints));
    setClosedInput(String(next.closedPoints.length));
    setOpenInput(String(next.openPoints.length));
    setShowStandards(next.closedStandards.some(Boolean));
    setVariant(nextVariant);
    setDirty(true);
    setEditorKey(current => current + 1);
  }

  /** Açar vərəqinin şəkli və ya Word faylı → cavablar, ballar, standartlar. */
  async function importKey(files: UploadFile[]) {
    if (!files.length) return;
    const base = await baseForImport();
    if (!base) return;

    let working = base;
    let last: KsqVariant | null = null;
    const lines: StatusLine[] = [];
    const nextDoubt: Record<KsqVariant, number[]> =
      base === draft ? { ...doubt } : { A: [], B: [] };

    for (const file of files) {
      setKeyStatus({
        lines: [...lines, { text: `${file.name} oxunur…` }],
        busy: true,
      });
      try {
        const result = isDocx(file)
          ? await ksqApi.aiKey('extract', [], await docxText(file.uri))
          : await ksqApi.aiKey('extract', [file]);
        const note = result.qeyd ? ` ${result.qeyd}` : '';
        let applied = 0;
        for (const found of Array.isArray(result.variantlar)
          ? result.variantlar
          : []) {
          const done = applyKeyVariant(working, found, last ?? variant);
          if (!done) continue;
          working = done.draft;
          nextDoubt[done.variant] = [];
          last = done.variant;
          applied++;
          const miss = done.total - done.filled;
          lines.push({
            text: `${file.name}: ${done.variant} variantı — ${done.filled}/${
              done.total
            } cavab doldu${
              miss ? ` (${miss} sual boş qaldı, özünüz qeyd edin)` : ''
            }`,
            warn: miss > 0,
          });
        }
        if (!applied)
          lines.push({
            text: `${file.name}: açar tapılmadı.${note}`,
            warn: true,
          });
        else if (result.qeyd) lines.push({ text: result.qeyd });
      } catch (err) {
        lines.push({ text: `${file.name}: ${aiErrorText(err)}`, warn: true });
      }
    }

    refreshQuota();
    if (last) {
      applyImported(base, working, last);
      setDoubt(nextDoubt);
      lines.push(totalLine(working));
    }
    setKeyStatus({ lines });
  }

  function addSolveFiles(files: UploadFile[]) {
    if (!files.length) return;
    if (solveFiles.length + files.length > AI_MAX_IMAGES)
      toast(`Bir dəfəyə ən çox ${AI_MAX_IMAGES} səhifə göndərilir.`);
    setSolveFiles(current => [...current, ...files].slice(0, AI_MAX_IMAGES));
    setSolveStatus(null);
  }

  /** Açarı olmayan test: AI sual vərəqini həll edir. */
  async function solve() {
    const base = await baseForImport();
    if (!base) return;
    setSolveStatus({
      lines: [{ text: 'Suallar həll olunur… bu 1–2 dəqiqə çəkə bilər.' }],
      busy: true,
    });
    try {
      let text = '';
      for (const doc of solveFiles.filter(isDocx))
        text += `\n\n--- ${doc.name} ---\n${await docxText(doc.uri)}`;
      const result = await ksqApi.aiKey(
        'solve',
        solveFiles.filter(file => !isDocx(file)),
        text.trim() || undefined,
      );

      let next = base;
      let last: KsqVariant | null = null;
      const lines: StatusLine[] = [];
      const nextDoubt: Record<KsqVariant, number[]> = { A: [], B: [] };
      for (const found of Array.isArray(result.variantlar)
        ? result.variantlar
        : []) {
        const done = applyKeyVariant(next, found, last ?? variant, true);
        if (!done) continue;
        next = done.draft;
        nextDoubt[done.variant] = done.doubt;
        last = done.variant;
        lines.push({
          text:
            `${done.variant} variantı — ${done.filled}/${done.total} sualın cavabı çıxarıldı.` +
            (done.doubt.length
              ? ` Yoxlayın: ${done.doubt
                  .map(i => i + 1)
                  .join(', ')}-ci suallar (AI tam əmin deyil).`
              : ' Bütün suallarda əmindir, yenə də nəzər salın.'),
          warn: done.doubt.length > 0,
        });
      }
      if (!last) {
        setSolveStatus({
          lines: [
            {
              text: `Suallar tapılmadı. Daha aydın şəkil çəkin.${
                result.qeyd ? ` ${result.qeyd}` : ''
              }`,
              warn: true,
            },
          ],
        });
        return;
      }
      if (result.qeyd) lines.push({ text: result.qeyd });
      lines.push(totalLine(next));
      applyImported(base, next, last);
      setDoubt(nextDoubt);
      setSolveFiles([]);
      setSolveStatus({ lines });
    } catch (err) {
      setSolveStatus({ lines: [{ text: aiErrorText(err), warn: true }] });
    } finally {
      refreshQuota();
    }
  }

  /** Bal: tam ədəd, 0–100. Boş sahə 0 sayılır ki, NaN saxlanmasın. */
  function setPoint(
    field: 'closedPoints' | 'openPoints',
    index: number,
    raw: string,
  ) {
    const parsed = Number(raw.replace(/\D/g, '') || '0');
    const value = Math.max(0, Math.min(100, Math.round(parsed)));
    const next = [...draft[field]];
    next[index] = value;
    if (field === 'closedPoints') applyPoints(next, draft.openPoints);
    else applyPoints(draft.closedPoints, next);
  }

  async function save() {
    setError(null);
    if (!draft.name.trim()) {
      setError('Testin adını yazın.');
      return;
    }
    setSaving(true);
    try {
      const payload: SaveKsqTestRequest = {
        ...draft,
        name: draft.name.trim(),
        closedStandards: draft.closedStandards.map(value => value.trim()),
        openStandards: draft.openStandards.map(value => value.trim()),
      };
      const saved = testId
        ? await ksqApi.updateTest(testId, payload)
        : await ksqApi.createTest(payload);
      upsert(saved);
      setTestId(saved.id);
      setDraft(toDraft(saved));
      setFormat(detectFormat(saved.closedPoints, saved.openPoints));
      setDirty(false);
      toast('Açar yadda saxlanıldı.', 'success');
    } catch (err) {
      setError(apiErrorMessage(err, 'Açar yadda saxlanmadı.'));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!testId) return;
    Alert.alert(
      'Test silinsin?',
      `"${draft.name}" testi və onun bütün nəticələri silinəcək.`,
      [
        { text: 'Ləğv et', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await ksqApi.deleteTest(testId);
              remove(testId);
              setDirty(false);
              toast('Test silindi.');
              navigation.goBack();
            } catch (err) {
              toast(apiErrorMessage(err, 'Test silinmədi.'), 'error');
            }
          },
        },
      ],
    );
  }

  const statusNote = KSQ_VARIANTS.map(v => {
    const k = v === 'A' ? draft.keyA : draft.keyB;
    const filled = k.filter(x => x !== null).length;
    return keyReady(k, closedCount)
      ? `${v} variantı hazırdır`
      : `${v} variantı: ${filled}/${closedCount} cavab`;
  }).join(' · ');

  return (
    <FormScreen>
      <Card style={styles.card}>
        <AppText variant="h3">Açarı fayldan doldur</AppText>
        <AppText variant="small" tone="muted">
          KSQ-nin Word faylını (.docx) və ya açar səhifəsinin şəklini seçin.
          Testin adı, sual sayı, ballar, standartlar və düzgün cavablar özü
          doldurulur.
        </AppText>
        <View style={styles.chips}>
          <Button
            size="sm"
            icon="camera"
            disabled={aiBusy || !canUse('keyExtract')}
            onPress={async () => importKey(await takePhoto())}
          >
            Şəkil çək
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon="image"
            disabled={aiBusy || !canUse('keyExtract')}
            onPress={async () => importKey(await pickImages(4))}
          >
            Qalereya
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon="file-word-outline"
            disabled={aiBusy || !canUse('keyExtract')}
            onPress={async () => importKey(await pickDocx())}
          >
            Word faylı
          </Button>
        </View>
        <QuotaNote feature="keyExtract" />
        <StatusLines status={keyStatus} />
      </Card>

      <Card style={styles.card}>
        <AppText variant="h3">Sual vərəqindən açar çıxar</AppText>
        <AppText variant="small" tone="muted">
          Açarı olmayan test üçün: sual vərəqinin şəklini çəkin (ən çox{' '}
          {AI_MAX_IMAGES} səhifə). AI sualları həll edib düzgün cavabları qeyd
          edir. Əmin olmadığı suallar sarı rənglə göstərilir — saxlamazdan əvvəl
          onları mütləq yoxlayın. Açıq sualların meyarını AI yazmır.
        </AppText>
        <View style={styles.chips}>
          <Button
            size="sm"
            icon="camera"
            disabled={aiBusy || !canUse('solve')}
            onPress={async () => addSolveFiles(await takePhoto())}
          >
            Şəkil çək
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon="image"
            disabled={aiBusy || !canUse('solve')}
            onPress={async () => addSolveFiles(await pickImages(AI_MAX_IMAGES))}
          >
            Qalereya
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon="file-word-outline"
            disabled={aiBusy || !canUse('solve')}
            onPress={async () => addSolveFiles(await pickDocx())}
          >
            Word faylı
          </Button>
        </View>
        <QuotaNote feature="solve" />
        {solveFiles.length > 0 ? (
          <>
            <AppText variant="small">
              {solveFiles.length} səhifə seçildi. Bütün səhifələri əlavə edib
              "Açarı çıxar" basın.
            </AppText>
            <View style={styles.chips}>
              <Button
                size="sm"
                icon="key"
                disabled={aiBusy || !canUse('solve')}
                onPress={solve}
              >
                Açarı çıxar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={aiBusy}
                onPress={() => setSolveFiles([])}
              >
                Təmizlə
              </Button>
            </View>
          </>
        ) : null}
        <StatusLines status={solveStatus} />
      </Card>

      <Card style={styles.card}>
        <Input
          label="Testin adı"
          placeholder="məs. Riyaziyyat KSQ-2, 9-cu sinif"
          maxLength={200}
          value={draft.name}
          onChangeText={name => update({ name })}
        />
        <View style={styles.gap}>
          <AppText variant="label" style={{ color: app.textSecondary }}>
            Format
          </AppText>
          <View style={styles.chips}>
            {KSQ_PRESETS.map((preset, index) => (
              <Chip
                key={preset.label}
                active={format === index}
                onPress={() => selectPreset(index)}
              >
                {preset.label}
              </Chip>
            ))}
            <Chip
              active={format === KSQ_CUSTOM}
              onPress={() => setFormat(KSQ_CUSTOM)}
            >
              Sərbəst
            </Chip>
          </View>
        </View>
        <View style={styles.split}>
          <View style={styles.flex}>
            <Input
              label="Qapalı sual sayı"
              keyboardType="number-pad"
              editable={format === KSQ_CUSTOM}
              value={closedInput}
              onChangeText={raw =>
                handleCount(raw, setClosedInput, 1, KSQ_MAX_CLOSED, count =>
                  applyPoints(
                    normalize(draft.closedPoints, count, KSQ_NEW_CLOSED_POINTS),
                    draft.openPoints,
                  ),
                )
              }
              onBlur={() => setClosedInput(String(closedCount))}
            />
          </View>
          <View style={styles.flex}>
            <Input
              label="Açıq sual sayı"
              keyboardType="number-pad"
              editable={format === KSQ_CUSTOM}
              value={openInput}
              onChangeText={raw =>
                handleCount(raw, setOpenInput, 0, KSQ_MAX_OPEN, count =>
                  applyPoints(
                    draft.closedPoints,
                    normalize(draft.openPoints, count, KSQ_NEW_OPEN_POINTS),
                  ),
                )
              }
              onBlur={() => setOpenInput(String(openCount))}
            />
          </View>
        </View>
        {format !== KSQ_CUSTOM ? (
          <AppText variant="caption" tone="faint">
            Sual sayını dəyişmək üçün "Sərbəst" formatını seçin.
          </AppText>
        ) : (
          <>
            <View style={styles.split}>
              <View style={styles.flex}>
                <Input
                  label="Hər qapalı suala bal"
                  keyboardType="number-pad"
                  placeholder="məs. 5"
                  maxLength={3}
                  value={allClosed}
                  onChangeText={setAllClosed}
                />
              </View>
              <View style={styles.flex}>
                <Input
                  label="Hər açıq suala bal"
                  keyboardType="number-pad"
                  placeholder="məs. 10"
                  maxLength={3}
                  value={allOpen}
                  onChangeText={setAllOpen}
                />
              </View>
            </View>
            <Button size="sm" variant="secondary" onPress={applyAll}>
              Balları tətbiq et
            </Button>
          </>
        )}
      </Card>

      <Card style={styles.card}>
        <View style={styles.chips}>
          {KSQ_VARIANTS.map(v => (
            <Chip key={v} active={variant === v} onPress={() => setVariant(v)}>
              {`${v} variantı${
                keyReady(v === 'A' ? draft.keyA : draft.keyB, closedCount)
                  ? ' ✓'
                  : ''
              }`}
            </Chip>
          ))}
        </View>
        <AppText variant="caption" tone="faint">
          Düzgün cavaba toxunun · yanında sualın balı. Sarı sətirlər — AI-ın
          əmin olmadığı suallar.
        </AppText>
        <SwitchRow
          label="Standartları göstər"
          value={showStandards}
          onChange={setShowStandards}
        />

        <View style={styles.rows}>
          {draft.closedPoints.map((points, i) => (
            <BubbleRow
              key={i}
              number={i + 1}
              value={key[i] ?? null}
              onChange={letter => setAnswer(i, letter)}
              unsure={doubt[variant].includes(i)}
              aside={
                <View style={styles.aside}>
                  {showStandards ? (
                    <StandardInput
                      value={draft.closedStandards[i] ?? ''}
                      label={`${i + 1}. sualın standartı`}
                      onChange={value =>
                        setStandard('closedStandards', i, value)
                      }
                    />
                  ) : null}
                  <PointInput
                    value={points}
                    label={`${i + 1}. sualın balı`}
                    onChange={raw => setPoint('closedPoints', i, raw)}
                  />
                </View>
              }
            />
          ))}
        </View>

        {openCount > 0 ? (
          <View style={styles.gap}>
            <AppText variant="label" style={{ color: app.textSecondary }}>
              Açıq suallar — maksimum bal və meyar
            </AppText>
            {draft.openPoints.map((points, j) => {
              const number = closedCount + j + 1;
              return (
                <View key={`${editorKey}-${j}`} style={styles.gap}>
                  <View style={styles.openItem}>
                    <AppText style={styles.bold}>{number}.</AppText>
                    <PointInput
                      value={points}
                      label={`${number}. açıq sualın balı`}
                      onChange={raw => setPoint('openPoints', j, raw)}
                    />
                    <AppText variant="small" tone="faint">
                      bal
                    </AppText>
                    {showStandards ? (
                      <StandardInput
                        value={draft.openStandards[j] ?? ''}
                        label={`${number}. açıq sualın standartı`}
                        onChange={value =>
                          setStandard('openStandards', j, value)
                        }
                      />
                    ) : null}
                  </View>
                  <OpenQuestionEditor
                    number={number}
                    maxPoints={points}
                    question={draft.openQuestions[j] ?? emptyOpenQuestion()}
                    onQuestion={patch => setOpenQuestion(j, patch)}
                  />
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={[styles.total, { backgroundColor: app.chipBg }]}>
          <AppText variant="small">
            Cəmi:{' '}
            <AppText variant="small" style={styles.bold}>
              {total} bal
            </AppText>{' '}
            (qapalı: {totals.closed} + açıq: {totals.open})
          </AppText>
          {/* Yalnız xəbərdarlıqdır — 100-dən fərqli cəmi olan test də saxlanır. */}
          {total !== 100 ? (
            <AppText variant="small" style={{ color: palette.paid.text }}>
              Diqqət: cəmi bal 100 deyil.
            </AppText>
          ) : null}
        </View>

        <ErrorNote message={error} />
        <AppText variant="caption" tone="muted">
          {statusNote}
          {dirty ? ' · yadda saxlanmayıb' : ''}
        </AppText>
        <View style={styles.chips}>
          <Button icon="content-save" loading={saving} onPress={save}>
            {saving ? 'Saxlanılır…' : 'Açarı yadda saxla'}
          </Button>
          {testId ? (
            <Button
              variant="danger"
              icon="trash-can-outline"
              onPress={confirmDelete}
            >
              Sil
            </Button>
          ) : null}
        </View>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  gap: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  split: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  rows: { gap: 2 },
  point: {
    width: 48,
    height: 40,
    borderWidth: 1,
    borderRadius: radius.sm,
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: 14,
    padding: 0,
  },
  standard: { width: 72, fontSize: 12 },
  aside: { flexDirection: 'row', gap: 6 },
  openItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bold: { fontFamily: fonts.bold },
  total: { borderRadius: radius.md, padding: spacing.md, gap: 4 },
});
