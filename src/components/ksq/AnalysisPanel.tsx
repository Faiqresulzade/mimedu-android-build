import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import dayjs from 'dayjs';
import { ksqApi, type UploadFile } from '../../api';
import { AppText, Button, Card, Chip, Input } from '../ui';
import { Notice } from '../Notice';
import { apiErrorMessage } from '../../hooks/useApiError';
import { AI_MAX_IMAGES, useKsqQuota } from '../../hooks/useKsqQuota';
import { DocxError, docxText, isDocx } from '../../lib/docx';
import { shareBase64File } from '../../lib/files';
import { formatScore } from '../../lib/ksq';
import {
  analyze,
  autoText,
  groupTops,
  level,
  type AnalysisEntry,
  type AnalysisLang,
  type AnalysisTexts,
} from '../../lib/ksqAnalysis';
import { buildAnalysisDocx } from '../../lib/ksqExport';
import { KSQ_LANG_KEY } from '../../lib/ksqStorage';
import { pickDocx, pickImages, takePhoto } from '../../lib/pickImages';
import { toast } from '../../lib/toast';
import { fonts, palette, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { KsqProfile, KsqTest, SaveKsqTestRequest } from '../../types';
import { QuotaNote } from './QuotaNote';
import { StatusLines, type AiStatus } from './StatusLines';

const LABELS: Record<AnalysisLang, string[]> = {
  ru: [
    'Хорошо усвоенные стандарты',
    'Стандарты, вызвавшие затруднения, и типичные ошибки',
    'Задания / навыки, требующие дополнительной работы',
    'Работа с отстающими учащимися и дальнейшие шаги',
  ],
  az: [
    'Şagirdlərin daha yaxşı mənimsədikləri standartlar',
    'Çətinlik çəkdikləri standartlar və tipik səhvlər',
    'Əlavə iş tələb edən suallar / bacarıqlar',
    'Çətinlik çəkən şagirdlərlə görüləcək işlər və növbəti addımlar',
  ],
};

function toRequest(test: KsqTest): SaveKsqTestRequest {
  const {
    name,
    closedPoints,
    openPoints,
    keyA,
    keyB,
    closedStandards,
    openStandards,
    openQuestions,
    fenn,
    ksqNo,
  } = test;
  return {
    name,
    closedPoints,
    openPoints,
    keyA,
    keyB,
    closedStandards,
    openStandards,
    openQuestions,
    fenn,
    ksqNo,
  };
}

interface TableProps {
  head: string[];
  rows: { cells: (string | number)[]; low?: boolean }[];
  widths: number[];
}

/** Sütunları sabit enli cədvəl — ekrana sığmayanda yana sürüşür. */
function Table({ head, rows, widths }: TableProps) {
  const { app } = useAppTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator>
      <View style={[styles.table, { borderColor: app.borderLight }]}>
        <View style={[styles.tr, { backgroundColor: palette.online.bg }]}>
          {head.map((cell, i) => (
            <AppText
              key={i}
              variant="caption"
              style={[
                styles.td,
                styles.bold,
                { width: widths[i], borderColor: app.borderLight },
              ]}
            >
              {cell}
            </AppText>
          ))}
        </View>
        {rows.map((row, index) => (
          <View
            key={index}
            style={[
              styles.tr,
              row.low && { backgroundColor: palette.danger.bg },
            ]}
          >
            {row.cells.map((cell, i) => (
              <AppText
                key={i}
                variant="small"
                style={[
                  styles.td,
                  { width: widths[i], borderColor: app.borderLight },
                ]}
              >
                {String(cell)}
              </AppText>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

interface AnalysisPanelProps {
  /** Əsas test (fənn, KSQ №, standartlar bunda saxlanır). */
  test: KsqTest;
  /** Təhlilə daxil olan nəticələr — hər biri öz testi və variantı ilə. */
  entries: AnalysisEntry[];
  /** "" — sinif yazılmayıb. */
  sinif: string;
  profile: KsqProfile;
  onProfileChange: (profile: KsqProfile) => void;
  onTestSaved: (test: KsqTest) => void;
}

/** KSQ təhlili — 5 bölmə, Azərbaycan və ya rus dilində Word sənədi. */
export function AnalysisPanel({
  test,
  entries,
  sinif,
  profile,
  onProfileChange,
  onTestSaved,
}: AnalysisPanelProps) {
  const { canUse, refresh } = useKsqQuota();
  const [lang, setLang] = useState<AnalysisLang>('az');
  const [texts, setTexts] = useState<Record<string, AnalysisTexts>>({});
  const [date, setDate] = useState(() => dayjs().format('DD.MM.YYYY'));
  const [fenn, setFenn] = useState(test.fenn || 'Kimya');
  const [ksqNo, setKsqNo] = useState(test.ksqNo);
  const [status, setStatus] = useState<AiStatus>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KSQ_LANG_KEY)
      .then(value => value === 'ru' && setLang('ru'))
      .catch(() => undefined);
  }, []);

  const A = useMemo(() => analyze(entries), [entries]);
  const multi = A.groups.length > 1;
  const key = `${test.id}|${sinif}|${lang}|${A.n}|${A.groups
    .map(g => g.label + g.n)
    .join(',')}`;
  const T = texts[key] ?? autoText(A, lang);
  const sizeKey = sinif || '—';
  const size = profile.classSizes.find(c => c.sinif === sizeKey)?.count ?? null;
  const absent = size ? Math.max(0, size - A.n) : null;
  const hasStandards = entries.some(
    e =>
      e.test.closedStandards.some(Boolean) ||
      e.test.openStandards.some(Boolean),
  );

  function chooseLang(next: AnalysisLang) {
    setLang(next);
    AsyncStorage.setItem(KSQ_LANG_KEY, next).catch(() => undefined);
  }

  function setSize(raw: string) {
    const value = Number(raw.replace(/\D/g, ''));
    const others = profile.classSizes.filter(c => c.sinif !== sizeKey);
    onProfileChange({
      ...profile,
      classSizes:
        value > 0
          ? [...others, { sinif: sizeKey, count: Math.min(200, value) }]
          : others,
    });
  }

  async function saveTestMeta(
    patch: Partial<
      Pick<KsqTest, 'fenn' | 'ksqNo' | 'closedStandards' | 'openStandards'>
    >,
  ) {
    try {
      onTestSaved(
        await ksqApi.updateTest(test.id, { ...toRequest(test), ...patch }),
      );
      return true;
    } catch (error) {
      toast(apiErrorMessage(error, 'Test yenilənmədi.'), 'error');
      return false;
    }
  }

  /** KSQ vərəqindən (şəkil və ya Word) sualların standartlarını oxuyur. */
  async function readStandards(files: UploadFile[]) {
    if (!files.length) return;
    setStatus({ lines: [{ text: 'Standartlar oxunur…' }], busy: true });
    try {
      let text = '';
      for (const doc of files.filter(isDocx))
        text += `\n${await docxText(doc.uri)}`;
      const images = files
        .filter(file => !isDocx(file))
        .slice(0, AI_MAX_IMAGES);
      const result = await ksqApi.aiStandards(images, text.trim() || undefined);
      const list = (Array.isArray(result.suallar) ? result.suallar : []).filter(
        x => x && Number(x.n) > 0 && x.standart,
      );
      if (!list.length) {
        setStatus({
          lines: [
            {
              text: 'Sualların yanında standart tapılmadı. Standartları açarda əl ilə yazın.',
              warn: true,
            },
          ],
        });
        return;
      }
      const closed = test.closedPoints.length;
      const find = (n: number) =>
        String(list.find(x => Number(x.n) === n)?.standart ?? '').trim();
      const saved = await saveTestMeta({
        closedStandards: test.closedPoints.map(
          (_, i) => find(i + 1) || test.closedStandards[i] || '',
        ),
        openStandards: test.openPoints.map(
          (_, j) => find(closed + j + 1) || test.openStandards[j] || '',
        ),
      });
      setStatus(null);
      if (saved) {
        setTexts({});
        toast(`${list.length} sualın standartı oxundu.`, 'success');
      }
    } catch (error) {
      const message =
        error instanceof DocxError
          ? error.message
          : apiErrorMessage(
              error,
              'Oxunmadı. Başqa şəkil və ya Word faylı ilə cəhd edin.',
            );
      setStatus({ lines: [{ text: message, warn: true }] });
    } finally {
      refresh();
    }
  }

  async function exportDoc() {
    setExporting(true);
    try {
      const { base64, fileName } = await buildAnalysisDocx({
        lang,
        analysis: A,
        texts: T,
        testName: test.name,
        sinif,
        school: profile.school,
        teacher: profile.teacher,
        fenn,
        ksqNo,
        date,
        size,
        absent,
      });
      await shareBase64File(base64, fileName);
    } catch {
      toast('Fayl yaradılmadı.', 'error');
    } finally {
      setExporting(false);
    }
  }

  const right: [string, string | number][] = [
    ['Keyfiyyət faizi (4 və 5)', `${A.keyf}%`],
    ['Ən yüksək nəticə', formatScore(A.hi)],
    ['Ən aşağı nəticə', formatScore(A.lo)],
    ['Qiymətləndirmə şkalası', `${A.max} ballıq`],
  ];
  const divergent = A.qs.filter(q => q.divergent).map(q => q.no);

  return (
    <Card style={styles.card}>
      <AppText variant="h2" accessibilityRole="header">
        KSQ təhlili
      </AppText>
      {multi ? (
        <Notice
          tone="info"
          text={`Birləşdirilmiş təhlil: ${A.groups
            .map(g => `${g.label} variantı — ${g.n} şagird`)
            .join(', ')}`}
        />
      ) : null}
      <AppText variant="small" tone="muted">
        Təhlilin dili (Word faylı və 5-ci bölmənin mətnləri):
      </AppText>
      <View style={styles.row}>
        <Chip active={lang === 'az'} onPress={() => chooseLang('az')}>
          Azərbaycan dili
        </Chip>
        <Chip active={lang === 'ru'} onPress={() => chooseLang('ru')}>
          Русский язык
        </Chip>
      </View>

      <AppText variant="small">
        {sinif || 'Bu sinif'} üzrə {A.n} şagirdin nəticəsi yoxlanılıb.
      </AppText>
      <Input
        label="Sinifdə ümumi şagird sayı"
        keyboardType="number-pad"
        maxLength={3}
        placeholder={`məs. ${A.n + 2}`}
        value={size ? String(size) : ''}
        onChangeText={setSize}
      />
      <Input
        label="Məktəb"
        maxLength={300}
        value={profile.school}
        onChangeText={school => onProfileChange({ ...profile, school })}
      />
      <Input
        label="Müəllim"
        maxLength={200}
        value={profile.teacher}
        onChangeText={teacher => onProfileChange({ ...profile, teacher })}
      />
      <Input
        label="Fənn"
        maxLength={100}
        value={fenn}
        onChangeText={setFenn}
        onBlur={() => fenn !== test.fenn && saveTestMeta({ fenn })}
      />
      <View style={styles.split}>
        <View style={styles.flex}>
          <Input
            label="KSQ №"
            maxLength={20}
            value={ksqNo}
            onChangeText={setKsqNo}
            onBlur={() => ksqNo !== test.ksqNo && saveTestMeta({ ksqNo })}
          />
        </View>
        <View style={styles.flex}>
          <Input
            label="Tarix"
            maxLength={30}
            value={date}
            onChangeText={setDate}
          />
        </View>
      </View>

      {!hasStandards ? (
        <View style={styles.section}>
          <Notice text="Standartlar üzrə faiz üçün hər sualın standartı lazımdır. KSQ vərəqini (şəkil və ya Word faylı) seçin — sualların yanındakı standartlar oxunacaq." />
          <View style={styles.row}>
            <Button
              size="sm"
              icon="camera"
              disabled={status?.busy || !canUse('standards')}
              onPress={async () => readStandards(await takePhoto())}
            >
              Şəkil çək
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon="image"
              disabled={status?.busy || !canUse('standards')}
              onPress={async () =>
                readStandards(await pickImages(AI_MAX_IMAGES))
              }
            >
              Qalereya
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon="file-word-outline"
              disabled={status?.busy || !canUse('standards')}
              onPress={async () => readStandards(await pickDocx())}
            >
              Word faylı
            </Button>
          </View>
          <QuotaNote feature="standards" />
          <StatusLines status={status} />
        </View>
      ) : null}

      <AppText variant="h3">1. Ümumi məlumat və nəticələr</AppText>
      <Table
        head={['Göstərici', 'Şagird', 'Göstərici', 'Nəticə']}
        widths={[150, 64, 160, 80]}
        rows={[
          {
            cells: [
              'İştirak edən şagirdlər',
              A.n,
              'Sinif üzrə orta bal',
              A.avg.toFixed(1),
            ],
          },
          {
            cells: [
              'İştirak etməyən şagirdlər',
              absent ?? '?',
              'Mənimsəmə faizi',
              `${A.mens}%`,
            ],
          },
          ...A.bands.map((b, i) => ({
            cells: [
              `${b.a}–${b.b} bal toplayanlar`,
              b.c,
              right[i][0],
              right[i][1],
            ],
          })),
        ]}
      />

      <AppText variant="h3">2. Düzgün cavabların sayına görə bölgü</AppText>
      <Table
        head={['Düzgün cavab sayı', 'Şagird sayı', 'Qeyd']}
        widths={[140, 100, 90]}
        rows={A.dist.map((d, i) => ({
          cells: [
            `${d.a}–${d.b} sual`,
            d.c,
            ['0–40%', '41–60%', '61–80%', '81–100%'][i],
          ],
        }))}
      />

      <AppText variant="h3">3. Suallar üzrə nəticələrin təhlili</AppText>
      <Table
        head={[
          'Sual №',
          'Standart',
          'Düzgün',
          'Səhv',
          'Cavabsız',
          'Uğur',
          ...(multi ? A.groups.map(g => `${g.label}: uğur`) : []),
          'Ən çox seçilən səhv',
        ]}
        widths={[
          72,
          84,
          68,
          56,
          76,
          60,
          ...(multi ? A.groups.map(() => 76) : []),
          130,
        ]}
        rows={A.qs.map(q => ({
          low: q.rate < 50,
          cells: [
            q.type === 'a' ? `${q.no} açıq` : q.no,
            q.std.join(', ') || '—',
            q.ok,
            q.wrong,
            q.blank,
            `${q.rate}%`,
            ...(multi
              ? A.groups.map(g =>
                  q.byGroup[g.label] ? `${q.byGroup[g.label].rate}%` : '—',
                )
              : []),
            multi
              ? groupTops(q) || '—'
              : q.top
              ? `${q.top.o} (${q.top.c})`
              : '—',
          ],
        }))}
      />
      {divergent.length > 0 ? (
        <Notice
          text={`Variantlar arasında uğur fərqi 25%-dən çox olan suallar: ${divergent.join(
            ', ',
          )}. Bu sualların çətinliyi variantlarda eyni olmaya bilər.`}
        />
      ) : null}
      <AppText variant="caption" tone="faint">
        Açıq suallarda "düzgün" — tam bal alanlar; uğur faizi = toplanan
        balların cəmi ÷ mümkün bal × 100.
      </AppText>

      <AppText variant="h3">4. Standartlar (bacarıqlar) üzrə təhlil</AppText>
      {A.stds.length ? (
        <Table
          head={['Standart', 'Suallar', 'Mənimsəmə', 'Qeyd']}
          widths={[84, 90, 90, 200]}
          rows={A.stds.map(s => ({
            low: s.p < 50,
            cells: [
              s.s,
              s.qs.map(q => q.no).join(', '),
              `${s.p}%`,
              level(s.p, 'az'),
            ],
          }))}
        />
      ) : (
        <AppText variant="small" tone="muted">
          Standartlar daxil edilməyib.
        </AppText>
      )}

      <AppText variant="h3">5. Təhlilin nəticəsi və görüləcək işlər</AppText>
      {(['t1', 't2', 't3', 't4'] as const).map((field, i) => (
        <Input
          key={field}
          label={LABELS[lang][i]}
          multiline
          value={T[field]}
          onChangeText={value =>
            setTexts(current => ({
              ...current,
              [key]: { ...T, [field]: value },
            }))
          }
          style={styles.area}
        />
      ))}
      <Button
        fullWidth
        icon="file-word-outline"
        loading={exporting}
        onPress={exportDoc}
      >
        {lang === 'ru'
          ? 'Rusca təhlili Word faylı kimi paylaş'
          : 'Təhlili Word faylı kimi paylaş'}
      </Button>
      <Button
        fullWidth
        variant="secondary"
        onPress={() => {
          setTexts(({ [key]: _old, ...rest }) => rest);
          toast('Mətnlər yenidən yazıldı.');
        }}
      >
        Mətnləri yenidən yaz
      </Button>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  section: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  split: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  area: { minHeight: 90, textAlignVertical: 'top' },
  table: { borderTopWidth: 1, borderLeftWidth: 1 },
  tr: { flexDirection: 'row' },
  td: {
    borderRightWidth: 1,
    borderBottomWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  bold: { fontFamily: fonts.bold },
});
