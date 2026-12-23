import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { ksqApi } from '../../../api';
import {
  AppText,
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  Select,
  StatCard,
} from '../../../components/ui';
import { AnalysisPanel } from '../../../components/ksq/AnalysisPanel';
import { ResultEditor } from '../../../components/ksq/ResultEditor';
import { FormScreen } from '../../../components/FormScreen';
import { Notice } from '../../../components/Notice';
import { QueryState } from '../../../components/QueryState';
import { useKsqTests } from '../../../hooks/useKsqTests';
import { apiErrorMessage } from '../../../hooks/useApiError';
import { confirm } from '../../../lib/confirm';
import { shareBase64File, shareTextFile } from '../../../lib/files';
import {
  buildResultsCsv,
  csvFileName,
  formatScore,
  normalizeClass,
} from '../../../lib/ksq';
import type { AnalysisEntry } from '../../../lib/ksqAnalysis';
import { buildResultsXlsx, exportFileName } from '../../../lib/ksqExport';
import {
  KSQ_LAST_CLASS_KEY,
  readMerge,
  writeMerge,
} from '../../../lib/ksqStorage';
import { queryKeys } from '../../../lib/queryKeys';
import { toast } from '../../../lib/toast';
import { layout, fonts, HIT_SIZE, palette, spacing } from '../../../theme';
import { useAppTheme } from '../../../theme/useAppTheme';
import type {
  KsqProfile,
  KsqResult,
  KsqTest,
  SaveKsqResultRequest,
} from '../../../types';
import type { RootStackScreenProps } from '../../../navigation/types';

/** Sinif filtri: "sinif yazılmayıb" seçimi. */
const NO_CLASS = '__none';
const emptyProfile: KsqProfile = { school: '', teacher: '', classSizes: [] };

/** Adın sonundakı variant hərfi: "9-cu sinif KSQ-1 A" → { base: "9-cu sinif ksq-1", letter: "A" }. */
function splitVariantName(name: string) {
  const m = name
    .trim()
    .match(
      /^(.*?)[\s\-_.,(]*(?:variant[ıi]?\s*)?\(?([AB])\)?(?:\s*variant[ıi]?)?\s*$/i,
    );
  if (!m || !m[1].trim()) return null;
  return {
    base: m[1].trim().toLocaleLowerCase('az'),
    letter: m[2].toUpperCase(),
  };
}

/** Eyni sual sayı (qapalı və açıq) — birləşdirmək olar. */
const sameShape = (a: KsqTest, b: KsqTest) =>
  a.closedPoints.length === b.closedPoints.length &&
  a.openPoints.length === b.openPoints.length;

const inClass = (result: KsqResult, filter: string) =>
  !filter ||
  (filter === NO_CLASS ? !result.sinif.trim() : result.sinif === filter);

const byName = (a: KsqResult, b: KsqResult) =>
  (a.ad || '').localeCompare(b.ad || '', 'az', { numeric: true });

export function KsqResultsScreen({
  route,
}: RootStackScreenProps<'KsqResults'>) {
  const { app } = useAppTheme();
  const client = useQueryClient();
  const { query: testsQuery, tests, upsert } = useKsqTests();
  const [picked, setPicked] = useState<string | null>(
    route.params?.testId ?? null,
  );
  // Susmaya görə ən son yaradılan test açılır.
  const testId = picked ?? tests[tests.length - 1]?.id ?? '';
  const [sinif, setSinif] = useState('');
  const [merged, setMerged] = useState<string[]>([]);
  const [assignClass, setAssignClass] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [moveTo, setMoveTo] = useState('');
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setMerged([]);
    if (testId) readMerge(testId).then(ids => !cancelled && setMerged(ids));
    return () => {
      cancelled = true;
    };
  }, [testId]);

  const test = tests.find(t => t.id === testId) ?? null;
  const testById = useMemo(() => new Map(tests.map(t => [t.id, t])), [tests]);
  const mergedTests = useMemo(
    () =>
      merged
        .map(id => testById.get(id))
        .filter((t): t is KsqTest => Boolean(t)),
    [merged, testById],
  );
  const isMerged = Boolean(test) && mergedTests.length > 0;
  const ids = useMemo(
    () => (testId ? [testId, ...mergedTests.map(t => t.id)] : []),
    [testId, mergedTests],
  );

  const query = useQuery({
    queryKey: queryKeys.ksqResults({ ids }),
    enabled: !testsQuery.isLoading,
    queryFn: async () => {
      if (!ids.length) return (await ksqApi.results()).items;
      const lists = await Promise.all(
        ids.map(id => ksqApi.results({ testId: id })),
      );
      return lists.flatMap(list => list.items);
    },
  });
  const all = useMemo(() => query.data ?? [], [query.data]);
  const reload = () =>
    client.invalidateQueries({ queryKey: ['ksq', 'results'] });

  const classes = useMemo(
    () =>
      [...new Set(all.map(r => r.sinif).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'az'),
      ),
    [all],
  );
  const hasNoClass = all.some(r => !r.sinif.trim());

  // Test açılanda son yoxlanan sinif seçilir.
  const autoClassFor = useRef('');
  useEffect(() => {
    if (!query.data || autoClassFor.current === testId) return;
    autoClassFor.current = testId;
    AsyncStorage.getItem(KSQ_LAST_CLASS_KEY)
      .then(last => last && classes.includes(last) && setSinif(last))
      .catch(() => undefined);
  }, [query.data, classes, testId]);

  // Filtr dəyişəndə seçim sıfırlanır.
  useEffect(() => {
    setSelected([]);
    setEditingId(null);
  }, [testId, sinif]);

  const rows = useMemo(
    () => all.filter(r => inClass(r, sinif)).sort(byName),
    [all, sinif],
  );
  /** Adsız nəticələr "Adsız şagird 1, 2…" kimi nömrələnir ki, bir-birindən seçilsin. */
  const unnamed = rows.filter(r => !r.ad.trim()).map(r => r.id);
  const nameOf = (r: KsqResult) =>
    r.ad || `Adsız şagird ${unnamed.indexOf(r.id) + 1}`;
  const average = rows.length
    ? rows.reduce((t, r) => t + r.bal, 0) / rows.length
    : 0;

  /** Birləşdirməyə uyğun testlər; adı "…A"/"…B" kimi uyğun gələn tövsiyə olunur. */
  const candidates = useMemo(() => {
    if (!test) return [];
    const own = splitVariantName(test.name);
    return tests
      .filter(t => t.id !== test.id && sameShape(t, test))
      .map(t => {
        const other = splitVariantName(t.name);
        return {
          test: t,
          recommended: Boolean(
            own &&
              other &&
              own.base === other.base &&
              own.letter !== other.letter,
          ),
        };
      })
      .sort(
        (a, b) =>
          Number(b.recommended) - Number(a.recommended) ||
          a.test.name.localeCompare(b.test.name, 'az'),
      );
  }, [test, tests]);

  function toggleMerge(id: string) {
    const next = merged.includes(id)
      ? merged.filter(x => x !== id)
      : [...merged, id];
    setMerged(next);
    writeMerge(testId, next);
  }

  /** Birləşdirilmiş testlərdə testin adındakı hərf (yoxdursa adı), tək testdə şagirdin öz variantı. */
  const groupOf = useCallback(
    (r: KsqResult) => {
      const own = testById.get(r.testId);
      if (!isMerged || !own) return r.variant;
      const letters = [test!, ...mergedTests].map(
        t => splitVariantName(t.name)?.letter ?? null,
      );
      const unique =
        letters.every(Boolean) && new Set(letters).size === letters.length;
      return unique ? splitVariantName(own.name)!.letter : own.name;
    },
    [isMerged, testById, test, mergedTests],
  );

  // Təhlil sinif üzrə aparılır: bir neçə sinif varsa və filtr seçilməyibsə, sinif seçmək istənir.
  const analysis = useMemo(() => {
    const withAnswers = test ? all.filter(r => r.cavablar.length > 0) : [];
    if (!withAnswers.length) return null;
    const named = [
      ...new Set(withAnswers.map(r => r.sinif.trim()).filter(Boolean)),
    ];
    if (!sinif && named.length > 1) return { pick: true as const };
    const effective =
      sinif ||
      (named.length === 1 && withAnswers.every(r => r.sinif.trim())
        ? named[0]
        : '');
    const entries = withAnswers
      .filter(r => inClass(r, effective))
      .map(r => ({
        result: r,
        test: testById.get(r.testId) ?? test,
        group: groupOf(r),
      }))
      .filter((e): e is AnalysisEntry => Boolean(e.test));
    return {
      pick: false as const,
      entries,
      sinif: effective === NO_CLASS ? '' : effective,
    };
  }, [test, all, sinif, testById, groupOf]);

  /* Məktəb, müəllim, sinifdəki şagird sayı — bir az gözləyib saxlanılır. */
  const profileQuery = useQuery({
    queryKey: queryKeys.ksqProfile,
    queryFn: ksqApi.profile,
    retry: false,
  });
  const [profileDraft, setProfileDraft] = useState<KsqProfile | null>(null);
  const profileTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  function changeProfile(next: KsqProfile) {
    setProfileDraft(next);
    clearTimeout(profileTimer.current);
    profileTimer.current = setTimeout(() => {
      ksqApi
        .saveProfile(next)
        .then(saved => client.setQueryData(queryKeys.ksqProfile, saved))
        .catch(err =>
          toast(apiErrorMessage(err, 'Məlumatlar saxlanmadı.'), 'error'),
        );
    }, 800);
  }

  async function remove(r: KsqResult) {
    if (
      !(await confirm(
        'Nəticə silinsin?',
        `${nameOf(r)} — nəticəsi silinəcək.`,
        'Sil',
      ))
    )
      return;
    try {
      await ksqApi.deleteResult(r.id);
      await reload();
      toast('Nəticə silindi.');
    } catch (err) {
      toast(apiErrorMessage(err, 'Nəticə silinmədi.'), 'error');
    }
  }

  /** Nəticəni yenidən saxlayır (bal serverdə yenidən hesablanır), sonra köhnəsini silir. */
  async function replaceResult(old: KsqResult, request: SaveKsqResultRequest) {
    await ksqApi.saveResult(request);
    try {
      await ksqApi.deleteResult(old.id);
    } catch {
      toast(
        'Köhnə nəticə silinmədi — siyahıda iki dəfə görünə bilər, artığını silin.',
        'error',
      );
    }
  }

  async function saveEdit(old: KsqResult, request: SaveKsqResultRequest) {
    setSaving(true);
    try {
      await replaceResult(old, request);
      await reload();
      setEditingId(null);
      toast('Nəticə yeniləndi.', 'success');
    } catch (err) {
      toast(apiErrorMessage(err, 'Nəticə saxlanmadı.'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function move() {
    const target = normalizeClass(moveTo);
    if (!target) return toast('Hansı sinfə köçürüləcəyini yazın.');
    setMoving(true);
    let moved = 0;
    try {
      for (const r of rows.filter(item => selected.includes(item.id))) {
        const { testId: id, ad, variant, kod, cavablar, aciq } = r;
        await replaceResult(r, {
          testId: id,
          sinif: target,
          ad,
          variant,
          kod,
          cavablar,
          aciq,
        });
        moved++;
      }
      toast(`${moved} nəticə ${target} sinfinə köçürüldü.`, 'success');
    } catch (err) {
      toast(
        apiErrorMessage(
          err,
          `${moved} nəticə köçürüldü, qalanları köçürülmədi.`,
        ),
        'error',
      );
    } finally {
      setMoving(false);
      setSelected([]);
      setMoveTo('');
      reload();
    }
  }

  async function assign() {
    const value = normalizeClass(assignClass);
    if (!value) return toast('Sinfi yazın.');
    try {
      let updated = 0;
      for (const id of ids) updated += await ksqApi.assignClass(id, value);
      setAssignClass('');
      await reload();
      setSinif(value);
      toast(`${updated} nəticə ${value} sinfinə aid edildi.`, 'success');
    } catch (err) {
      toast(apiErrorMessage(err, 'Sinfə aid edilmədi.'), 'error');
    }
  }

  async function exportXlsx() {
    const suffix = sinif && sinif !== NO_CLASS ? sinif : '';
    const title = `${test?.name ?? 'Bütün testlər'}${
      suffix ? ` — ${suffix}` : ''
    }${isMerged ? ' (birləşdirilmiş)' : ''}`;
    try {
      const entries = [...rows]
        .sort((a, b) => a.sinif.localeCompare(b.sinif, 'az') || byName(a, b))
        .map(r => ({
          result: r,
          test: testById.get(r.testId) ?? test,
          group: groupOf(r),
        }));
      const base64 = await buildResultsXlsx(entries, title);
      await shareBase64File(
        base64,
        exportFileName(
          `${test?.name ?? 'ksq'}${suffix ? `_${suffix}` : ''}_netice`,
          '.xlsx',
        ),
      );
    } catch {
      toast('Fayl yaradılmadı.', 'error');
    }
  }

  async function exportCsv() {
    try {
      await shareTextFile(buildResultsCsv(rows), csvFileName());
    } catch {
      toast('CSV paylaşılmadı.', 'error');
    }
  }

  return (
    <FormScreen>
      <Card style={styles.card}>
        <Select
          label="Test"
          value={testId}
          onChange={value => {
            setPicked(value);
            setSinif('');
          }}
          options={[
            { value: '', label: 'Bütün testlər' },
            ...tests.map(t => ({ value: t.id, label: t.name })),
          ]}
        />
        <Select
          label="Sinif"
          value={sinif}
          onChange={setSinif}
          options={[
            { value: '', label: 'Bütün siniflər' },
            ...classes.map(c => ({ value: c, label: c })),
            ...(hasNoClass
              ? [{ value: NO_CLASS, label: 'Sinif yazılmayıb' }]
              : []),
          ]}
        />
        {test && candidates.length > 0 ? (
          <View style={styles.gap}>
            <AppText variant="label" tone="heading">
              Variantları birləşdir
            </AppText>
            <AppText variant="small" tone="muted">
              A və B variantları ayrı test kimi saxlanıbsa, digər variantı seçin
              — nəticələr, təhlil, Word və Excel bütün sinif üzrə birlikdə
              çıxacaq. Hər şagird öz testinin açarı ilə hesablanır.
            </AppText>
            <View style={styles.chips}>
              {candidates.map(({ test: t, recommended }) => (
                <Chip
                  key={t.id}
                  active={merged.includes(t.id)}
                  onPress={() => toggleMerge(t.id)}
                >
                  {`${merged.includes(t.id) ? '✓' : '+'} ${t.name}${
                    recommended ? ' (tövsiyə)' : ''
                  }`}
                </Chip>
              ))}
            </View>
          </View>
        ) : null}
        {sinif === NO_CLASS && rows.length > 0 && testId ? (
          <View style={styles.gap}>
            <Notice text="Bu nəticələrdə sinif yazılmayıb. Sinfi yazıb bu nəticələri ona aid edin — sonra sinif üzrə təhlil açılacaq." />
            <Input
              label="Sinif"
              placeholder="məs. 9B"
              maxLength={20}
              value={assignClass}
              onChangeText={setAssignClass}
            />
            <Button size="sm" onPress={assign}>
              Sinfə aid et
            </Button>
          </View>
        ) : null}
      </Card>

      <View style={styles.stats}>
        <StatCard label="Şagird" value={String(rows.length)} />
        <StatCard
          label="Orta bal"
          value={rows.length ? formatScore(Math.round(average * 10) / 10) : '—'}
        />
      </View>
      <StatCard
        label="Ən yüksək"
        value={
          rows.length ? formatScore(Math.max(...rows.map(r => r.bal))) : '—'
        }
      />

      <View style={styles.chips}>
        <Button
          variant="secondary"
          icon="microsoft-excel"
          disabled={!rows.length}
          onPress={exportXlsx}
        >
          Excel cədvəli
        </Button>
        <Button
          variant="ghost"
          icon="share-variant"
          disabled={!rows.length}
          onPress={exportCsv}
        >
          CSV
        </Button>
      </View>

      {unnamed.length > 0 ? (
        <Notice
          text={`${unnamed.length} nəticədə şagirdin adı yazılmayıb. Sətirdəki qələm düyməsi ilə adı yaza bilərsiniz.`}
        />
      ) : null}

      {selected.length > 0 ? (
        <Card style={styles.card}>
          <AppText variant="label" tone="heading">
            Seçilmiş {selected.length} nəticəni başqa sinfə köçür
          </AppText>
          <Input
            label="Sinif"
            placeholder="məs. 9B"
            maxLength={20}
            value={moveTo}
            onChangeText={setMoveTo}
          />
          <View style={styles.chips}>
            <Button size="sm" loading={moving} onPress={move}>
              Köçür
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={moving}
              onPress={() => setSelected(rows.map(r => r.id))}
            >
              Hamısını seç
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={moving}
              onPress={() => setSelected([])}
            >
              Seçimi ləğv et
            </Button>
          </View>
        </Card>
      ) : null}

      <QueryState
        isLoading={query.isPending}
        error={query.error}
        onRetry={query.refetch}
        errorFallback="Nəticələr yüklənmədi."
      >
        {rows.length === 0 ? (
          <EmptyState
            title="Hələ yoxlanmış kart yoxdur"
            text="Saxladığınız nəticələr burada görünəcək."
          />
        ) : (
          <Card padded={false}>
            {rows.map((r, index) => {
              const own = testById.get(r.testId);
              const checked = selected.includes(r.id);
              return (
                <View
                  key={r.id}
                  style={
                    index > 0 && [
                      layout.dividerTop,
                      { borderTopColor: app.borderLight },
                    ]
                  }
                >
                  <View style={styles.row}>
                    <Pressable
                      onPress={() =>
                        setSelected(cur =>
                          checked
                            ? cur.filter(x => x !== r.id)
                            : [...cur, r.id],
                        )
                      }
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                      accessibilityLabel={`${nameOf(r)} seç`}
                      style={styles.icon}
                    >
                      <Icon
                        name={
                          checked ? 'checkbox-marked' : 'checkbox-blank-outline'
                        }
                        size={22}
                        color={checked ? app.primary : app.faint}
                      />
                    </Pressable>
                    <View style={styles.flex}>
                      <AppText
                        variant="label"
                        tone={r.ad ? 'heading' : 'muted'}
                      >
                        {nameOf(r)}
                      </AppText>
                      <AppText variant="caption" tone="faint">
                        {[
                          r.sinif,
                          testId ? '' : r.test,
                          r.kod && `Kod ${r.kod}`,
                          `Variant ${groupOf(r)}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        Səhv: {r.sehv.length ? r.sehv.join(', ') : '—'}
                      </AppText>
                    </View>
                    <AppText style={styles.score}>
                      {formatScore(r.bal)}
                      <AppText variant="caption" tone="faint">
                        /{formatScore(r.max)}
                      </AppText>
                    </AppText>
                    {own ? (
                      <Pressable
                        onPress={() =>
                          setEditingId(editingId === r.id ? null : r.id)
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`${nameOf(r)} — redaktə et`}
                        style={styles.icon}
                      >
                        <Icon
                          name="pencil-outline"
                          size={20}
                          color={app.primary}
                        />
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => remove(r)}
                      accessibilityRole="button"
                      accessibilityLabel={`${nameOf(r)} — sil`}
                      style={styles.icon}
                    >
                      <Icon
                        name="close"
                        size={20}
                        color={palette.danger.text}
                      />
                    </Pressable>
                  </View>
                  {editingId === r.id && own ? (
                    <ResultEditor
                      result={r}
                      test={own}
                      classes={classes}
                      saving={saving}
                      onSave={request => saveEdit(r, request)}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : null}
                </View>
              );
            })}
          </Card>
        )}
      </QueryState>

      {analysis?.pick ? (
        <Notice
          title="KSQ təhlili"
          text="Təhlil sinif üzrə aparılır. Yuxarıdan sinfi seçin."
        />
      ) : null}
      {test && analysis && !analysis.pick && analysis.entries.length > 0 ? (
        <AnalysisPanel
          key={`${test.id}|${merged.join(',')}|${analysis.sinif}`}
          test={test}
          entries={analysis.entries}
          sinif={analysis.sinif}
          profile={profileDraft ?? profileQuery.data ?? emptyProfile}
          onProfileChange={changeProfile}
          onTestSaved={upsert}
        />
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  gap: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  flex: { flex: 1, gap: 2 },
  score: { fontFamily: fonts.bold, fontSize: 15, marginLeft: spacing.sm },
  icon: {
    width: HIT_SIZE - 6,
    height: HIT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
