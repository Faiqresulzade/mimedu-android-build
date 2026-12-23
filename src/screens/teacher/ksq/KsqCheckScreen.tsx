import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  launchCamera,
  launchImageLibrary,
  type Asset,
} from 'react-native-image-picker';
import HapticFeedback from 'react-native-haptic-feedback';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError, ksqApi, type UploadFile } from '../../../api';
import {
  AppText,
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
} from '../../../components/ui';
import { QuotaNote } from '../../../components/ksq/QuotaNote';
import {
  gradingInProgress,
  hasAnyAnswer,
  ScanCard,
  type OpenCheck,
  type Scan,
} from '../../../components/ksq/ScanCard';
import { useKsqTests } from '../../../hooks/useKsqTests';
import { apiErrorMessage } from '../../../hooks/useApiError';
import { AI_MAX_IMAGES, useKsqQuota } from '../../../hooks/useKsqQuota';
import { confirm } from '../../../lib/confirm';
import {
  keyReady,
  normalize,
  normalizeClass,
  readyVariants,
  variantKey,
} from '../../../lib/ksq';
import { PICKER_OPTIONS } from '../../../lib/pickImages';
import { KSQ_LAST_CLASS_KEY } from '../../../lib/ksqStorage';
import { queryKeys } from '../../../lib/queryKeys';
import { ensureCameraPermission } from '../../../lib/permissions';
import { toast } from '../../../lib/toast';
import { spacing } from '../../../theme';
import { useAppTheme } from '../../../theme/useAppTheme';
import type { KsqTest, SaveKsqResultRequest } from '../../../types';
import type { RootStackScreenProps } from '../../../navigation/types';

/** Eyni anda neçə şəkil oxunur. Limit dəqiqədə 20 olduğu üçün 2 kifayətdir. */
const SCAN_CONCURRENCY = 2;

/** Limit bitib — şəkil AI-a getməyib, müəllim cavabları əllə qeyd edir. */
const isQuotaError = (error: unknown) =>
  error instanceof ApiError && error.status === 429;

function scanErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 0)
      return 'Şəbəkə xətası — internet bağlantısını yoxlayıb yenidən cəhd edin.';
    if (error.status === 504)
      return 'AI vaxtında cavab vermədi. "Yenidən oxu" ilə təkrar yoxlayın.';
  }
  return apiErrorMessage(
    error,
    'Kart oxunmadı. Cavabları əl ilə qeyd edə bilərsiniz.',
  );
}

let idCounter = 0;
const newId = () => `${Date.now()}-${++idCounter}`;

export function KsqCheckScreen({
  navigation,
  route,
}: RootStackScreenProps<'KsqCheck'>) {
  const { app } = useAppTheme();
  const client = useQueryClient();
  const { tests } = useKsqTests();
  const test = tests.find(t => t.id === route.params.testId) ?? null;
  const testRef = useRef<KsqTest | null>(test);
  testRef.current = test;

  const [sinif, setSinif] = useState('');
  const cls = normalizeClass(sinif);
  const { canUse, refresh: refreshQuota } = useKsqQuota();
  // Əvvəl istifadə olunan siniflər — eyni sinif fərqli yazılmasın deyə seçim üçün.
  const known = useQuery({
    queryKey: queryKeys.ksqResults({}),
    queryFn: () => ksqApi.results(),
  });
  const knownClasses = [
    ...new Set((known.data?.classes ?? []).map(normalizeClass).filter(Boolean)),
  ];

  useEffect(() => {
    AsyncStorage.getItem(KSQ_LAST_CLASS_KEY)
      .then(value => value && setSinif(current => current || value))
      .catch(() => undefined);
  }, []);

  function commitClass(value: string) {
    const next = normalizeClass(value);
    setSinif(next);
    AsyncStorage.setItem(KSQ_LAST_CLASS_KEY, next).catch(() => undefined);
  }
  const [scans, setScans] = useState<Scan[]>([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const scansRef = useRef(scans);
  scansRef.current = scans;

  useLayoutEffect(() => {
    if (test) navigation.setOptions({ title: test.name });
  }, [navigation, test]);

  const patchScan = useCallback((id: string, patch: Partial<Scan>) => {
    setScans(current =>
      current.map(s => (s.id === id ? { ...s, ...patch } : s)),
    );
  }, []);

  // Test (açar) dəyişəndə kartların massivləri yeni sual sayına gətirilir.
  useEffect(() => {
    if (!test) return;
    const closed = test.closedPoints.length;
    const open = test.openPoints.length;
    setScans(current =>
      current.map(scan =>
        scan.cavablar.length === closed && scan.aciq.length === open
          ? scan
          : {
              ...scan,
              cavablar: normalize(scan.cavablar, closed, null),
              blank: normalize(scan.blank, closed, false),
              aciq: normalize(scan.aciq, open, null),
              checks: normalize(scan.checks, open, null),
              aciqText: normalize(scan.aciqText, open, null),
            },
      ),
    );
  }, [test]);

  const processScan = useCallback(
    async (scan: Scan, scanTest: KsqTest) => {
      try {
        const result = await ksqApi.scan(
          { uri: scan.uri, name: scan.fileName, type: scan.mime },
          scanTest.closedPoints.length,
          scanTest.openPoints.length,
        );
        const current = testRef.current ?? scanTest;
        const fallbackVariant = readyVariants(current)[0] ?? 'A';
        const blanks = new Set(result.bos ?? []);
        patchScan(scan.id, {
          status: 'done',
          error: null,
          ad: result.ad ?? '',
          variant:
            result.variant && readyVariants(current).includes(result.variant)
              ? result.variant
              : fallbackVariant,
          kod: result.kod ?? '',
          cavablar: normalize(
            result.cavablar,
            current.closedPoints.length,
            null,
          ),
          blank: current.closedPoints.map((_, i) => blanks.has(i + 1)),
          // Kartda müəllimin yazdığı açıq sual balı (varsa) — 0 ilə maksimum arasında.
          aciq: current.openPoints.map((max, j) => {
            const value = result.aciqBal?.[j];
            return typeof value === 'number' && Number.isFinite(value)
              ? Math.max(0, Math.min(max, value))
              : null;
          }),
          aciqText: normalize(
            result.aciqCavablar ?? [],
            current.openPoints.length,
            null,
          ),
          unsure: result.unsure.filter(n => !blanks.has(n)),
          eminlik: result.eminlik ?? null,
          qeyd: result.qeyd,
        });
      } catch (error) {
        // Limit bitib: kart açıq qalır, cavablar əllə qeyd olunur.
        if (isQuotaError(error))
          patchScan(scan.id, {
            status: 'done',
            error: null,
            qeyd: scanErrorMessage(error),
          });
        else
          patchScan(scan.id, {
            status: 'error',
            error: scanErrorMessage(error),
          });
      } finally {
        refreshQuota();
      }
    },
    [patchScan, refreshQuota],
  );

  // Növbə: eyni anda ən çox SCAN_CONCURRENCY şəkil, əlavə olunma sırası ilə.
  useEffect(() => {
    if (!test) return;
    const processing = scans.filter(s => s.status === 'processing').length;
    const waiting = scans.filter(s => s.status === 'waiting');
    // Siyahıda yeni kartlar yuxarıdadır — köhnəsi əvvəl oxunsun.
    const next = waiting
      .slice(-Math.max(0, SCAN_CONCURRENCY - processing))
      .reverse();
    if (next.length === 0 || processing >= SCAN_CONCURRENCY) return;

    const ids = new Set(next.map(n => n.id));
    setScans(current =>
      current.map(s => (ids.has(s.id) ? { ...s, status: 'processing' } : s)),
    );
    next.forEach(scan => processScan(scan, test));
  }, [scans, test, processScan]);

  const patchCheck = useCallback(
    (id: string, j: number, check: OpenCheck, aciq?: number) => {
      setScans(current =>
        current.map(scan => {
          if (scan.id !== id) return scan;
          const checks = [...scan.checks];
          checks[j] = check;
          const values = [...scan.aciq];
          if (aciq !== undefined) values[j] = aciq;
          return { ...scan, checks, aciq: values };
        }),
      );
    },
    [],
  );

  /** Şagirdin açıq suala cavabını müəllimin meyarına görə AI ilə ballayır — yalnız düymə basılanda. */
  const gradeOpen = useCallback(
    async (scanId: string, j: number) => {
      const scanTest = testRef.current;
      const scan = scansRef.current.find(item => item.id === scanId);
      const question = scanTest?.openQuestions[j];
      if (!scanTest || !scan || !question?.meyar.trim()) return;

      const max = scanTest.openPoints[j];
      const card = scan.uri
        ? [{ uri: scan.uri, name: scan.fileName, type: scan.mime }]
        : [];
      patchCheck(scanId, j, { status: 'run' });
      try {
        const result = await ksqApi.aiGrade(
          [...card, ...scan.extra].slice(0, AI_MAX_IMAGES),
          {
            questionNo: scanTest.closedPoints.length + j + 1,
            maxPoints: max,
            sual: question.sual,
            meyar: question.meyar,
            cavab: question.cavab,
          },
        );
        const bal = Number(result.bal);
        if (
          result.tapildi === false ||
          result.bal === null ||
          result.bal === undefined ||
          !Number.isFinite(bal)
        ) {
          patchCheck(scanId, j, {
            status: 'nf',
            qeyd: String(result.qeyd ?? ''),
          });
          return;
        }
        const rounded = Math.max(0, Math.min(max, Math.round(bal * 2) / 2));
        patchCheck(
          scanId,
          j,
          {
            status: 'done',
            bal: rounded,
            eminlik: String(result.eminlik ?? ''),
            oxunan: String(result.oxunan ?? '').slice(0, 300),
            qeyd: String(result.qeyd ?? ''),
            items: (Array.isArray(result.meyarlar) ? result.meyarlar : [])
              .slice(0, 12)
              .map(item => ({
                meyar: String(item?.meyar ?? ''),
                bal: Number(item?.bal) || 0,
                max: Number(item?.max) || 0,
                izah: String(item?.izah ?? ''),
              })),
          },
          rounded,
        );
      } catch (error) {
        patchCheck(scanId, j, {
          status: 'err',
          err: apiErrorMessage(error, 'Yoxlama alınmadı, yenidən cəhd edin.'),
        });
      } finally {
        refreshQuota();
      }
    },
    [patchCheck, refreshQuota],
  );

  /** Açıq sualın cavabı başqa səhifədədirsə (kartla birlikdə ən çox AI_MAX_IMAGES şəkil). */
  const addExtra = useCallback(
    (scanId: string, files: UploadFile[]) => {
      const scan = scansRef.current.find(item => item.id === scanId);
      if (!files.length || !scan) return;
      const room = AI_MAX_IMAGES - (scan.uri ? 1 : 0) - scan.extra.length;
      if (files.length > room)
        toast(`Bir yoxlamaya ən çox ${AI_MAX_IMAGES} şəkil göndərilir.`);
      if (room <= 0) return;
      patchScan(scanId, { extra: [...scan.extra, ...files.slice(0, room)] });
      if (files.length <= room)
        toast(
          'Şəkil əlavə olundu. Açıq sualı yoxlamaq üçün "AI ilə yoxla" basın.',
        );
    },
    [patchScan],
  );

  /** `manualNote` verilibsə kart AI-a getmir — cavablar əllə qeyd olunur. */
  function newScan(
    current: KsqTest,
    asset: Asset | null,
    manualNote: string | null,
  ): Scan {
    const closed = current.closedPoints.length;
    const open = current.openPoints.length;
    return {
      id: newId(),
      uri: asset?.uri ?? '',
      fileName: asset?.fileName ?? 'kart.jpg',
      mime: asset?.type ?? 'image/jpeg',
      status: manualNote !== null ? 'done' : 'waiting',
      error: null,
      ad: '',
      variant: readyVariants(current)[0] ?? 'A',
      kod: '',
      cavablar: normalize([], closed, null),
      blank: normalize<boolean>([], closed, false),
      aciq: normalize([], open, null),
      aciqText: normalize([], open, null),
      checks: normalize<OpenCheck | null>([], open, null),
      extra: [],
      unsure: [],
      eminlik: null,
      qeyd: manualNote || null,
      saved: false,
      saving: false,
      expanded: false,
      sinif: cls,
    };
  }

  function addAssets(assets: Asset[]) {
    const current = testRef.current;
    if (!current) return 0;
    const note = canUse('card')
      ? null
      : 'Kart limiti bitdiyi üçün şəkil AI ilə oxunmadı. Cavabları şəklə baxaraq əllə qeyd edin.';
    const added = assets
      .filter(asset => asset.uri)
      .map(asset => newScan(current, asset, note));
    setScans(list => [...added.reverse(), ...list]);
    if (note) toast('Kart limiti bitib — cavabları əllə qeyd edin.');
    return added.length;
  }

  function addManual() {
    if (test) setScans(list => [newScan(test, null, ''), ...list]);
  }

  /** Ardıcıl çəkiliş: hər şəkildən sonra kamera yenidən açılır, "Geri" ilə dayanır. */
  async function shootSequence() {
    commitClass(sinif);
    if (!(await ensureCameraPermission())) return;
    let count = 0;
    for (;;) {
      const result = await launchCamera({
        ...PICKER_OPTIONS,
        saveToPhotos: false,
        cameraType: 'back',
      });
      if (result.didCancel || result.errorCode || !result.assets?.length) {
        if (result.errorCode && result.errorCode !== 'camera_unavailable')
          toast('Kamera açılmadı.', 'error');
        if (result.errorCode === 'camera_unavailable')
          toast('Bu cihazda kamera yoxdur.', 'error');
        break;
      }
      count += addAssets(result.assets);
      HapticFeedback.trigger('impactLight');
      toast(
        `${count} kart çəkildi — növbəti kartı çəkin və ya "Geri" ilə bitirin.`,
      );
    }
  }

  async function pickFromGallery() {
    commitClass(sinif);
    const result = await launchImageLibrary({
      ...PICKER_OPTIONS,
      selectionLimit: 0,
    });
    if (!result.assets?.length) return;
    const added = addAssets(result.assets);
    toast(
      added === 1 ? 'Şəkil oxunur…' : `${added} şəkil növbəyə əlavə olundu.`,
    );
  }

  function toRequest(scan: Scan, scanTest: KsqTest): SaveKsqResultRequest {
    return {
      testId: scanTest.id,
      sinif: scan.sinif,
      ad: scan.ad.trim(),
      variant: scan.variant,
      kod: scan.kod.trim(),
      cavablar: scan.cavablar,
      aciq: scan.aciq,
    };
  }

  const saveOne = useCallback(
    async (scan: Scan, withoutName = false) => {
      const current = testRef.current;
      if (!current) return;
      if (!scan.ad.trim() && !withoutName) {
        patchScan(scan.id, { askName: true });
        return;
      }
      patchScan(scan.id, { saving: true });
      try {
        await ksqApi.saveResult(toRequest(scan, current));
        patchScan(scan.id, { saving: false, saved: true, askName: false });
        client.invalidateQueries({ queryKey: ['ksq', 'results'] });
        toast('Nəticə saxlanıldı.', 'success');
      } catch (error) {
        patchScan(scan.id, { saving: false });
        toast(apiErrorMessage(error, 'Nəticə saxlanmadı.'), 'error');
      }
    },
    [patchScan, client],
  );

  const pending = scans.filter(
    s =>
      !s.saved &&
      (s.status === 'done' || s.status === 'error') &&
      hasAnyAnswer(s),
  );

  async function saveAll() {
    if (!test) return;
    const grading = pending.filter(gradingInProgress).length;
    if (grading)
      toast(
        `${grading} kartda açıq sual hələ yoxlanır — onları sonra saxlayın.`,
      );
    const savable = pending.filter(
      s =>
        !gradingInProgress(s) &&
        keyReady(variantKey(test, s.variant), test.closedPoints.length),
    );
    const skipped = pending.length - grading - savable.length;
    if (savable.length === 0) {
      toast(
        skipped > 0
          ? 'Kartların variant açarı hazır deyil.'
          : 'Saxlanacaq kart yoxdur.',
      );
      return;
    }
    const unnamed = savable.filter(s => !s.ad.trim()).length;
    if (
      unnamed > 0 &&
      !(await confirm(
        'Adsız kartlar var',
        `${unnamed} kartda şagirdin adı yazılmayıb. Yenə də saxlayım? (Adı sonra Nəticələr bölməsində yaza bilərsiniz.)`,
        'Saxla',
        false,
      ))
    ) {
      return;
    }
    const ids = new Set(savable.map(s => s.id));
    setBulkSaving(true);
    setScans(current =>
      current.map(s => (ids.has(s.id) ? { ...s, saving: true } : s)),
    );
    try {
      // Hamısı ya saxlanır, ya heç biri.
      await ksqApi.saveResults(savable.map(s => toRequest(s, test)));
      setScans(current =>
        current.map(s =>
          ids.has(s.id) ? { ...s, saving: false, saved: true } : s,
        ),
      );
      client.invalidateQueries({ queryKey: ['ksq', 'results'] });
      HapticFeedback.trigger('notificationSuccess');
      toast(
        skipped > 0
          ? `${savable.length} nəticə saxlanıldı. ${skipped} kartın açarı hazır deyil.`
          : `${savable.length} nəticə saxlanıldı.`,
        'success',
      );
    } catch (error) {
      setScans(current =>
        current.map(s => (ids.has(s.id) ? { ...s, saving: false } : s)),
      );
      toast(apiErrorMessage(error, 'Nəticələr saxlanmadı.'), 'error');
    } finally {
      setBulkSaving(false);
    }
  }

  const removeScan = useCallback((scan: Scan) => {
    setScans(current => current.filter(s => s.id !== scan.id));
  }, []);

  const retryScan = useCallback(
    (id: string) => patchScan(id, { status: 'waiting', error: null }),
    [patchScan],
  );

  function clearAll() {
    const unsaved = scans.filter(s => !s.saved && s.status !== 'error').length;
    const doClear = () => {
      // Oxunmaqda olan kartlar qalır — cavabları gələndə itməsin.
      setScans(current => current.filter(s => s.status === 'processing'));
      toast('Siyahı təmizləndi.');
    };
    if (unsaved > 0) {
      Alert.alert('Siyahı təmizlənsin?', `Saxlanmamış ${unsaved} kart var.`, [
        { text: 'Ləğv et', style: 'cancel' },
        { text: 'Təmizlə', style: 'destructive', onPress: doClear },
      ]);
    } else doClear();
  }

  const unsavedCount = scans.filter(s => !s.saved && hasAnyAnswer(s)).length;
  usePreventRemove(unsavedCount > 0, ({ data }) => {
    Alert.alert(
      'Saxlanmamış kartlar var',
      `${unsavedCount} kartın nəticəsi saxlanmayıb. Çıxılsın?`,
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

  const renderItem = useCallback(
    ({ item }: { item: Scan }) =>
      test ? (
        <ScanCard
          scan={item}
          test={test}
          onChange={patchScan}
          onSave={saveOne}
          onRetry={retryScan}
          onRemove={removeScan}
          onGrade={gradeOpen}
          onAddExtra={addExtra}
        />
      ) : null,
    [test, patchScan, saveOne, retryScan, removeScan, gradeOpen, addExtra],
  );

  if (!test) {
    return (
      <View
        style={[
          styles.flex,
          styles.content,
          { backgroundColor: app.background },
        ]}
      >
        <EmptyState
          title="Test tapılmadı"
          text="Test silinib və ya açarı hələ yüklənməyib."
        />
      </View>
    );
  }

  if (readyVariants(test).length === 0) {
    return (
      <View
        style={[
          styles.flex,
          styles.content,
          { backgroundColor: app.background },
        ]}
      >
        <EmptyState
          title="Açar hazır deyil"
          text="Ən azı bir variantın bütün cavablarını qeyd edin."
          action={
            <Button
              onPress={() => navigation.replace('KsqKey', { testId: test.id })}
            >
              Açara keç
            </Button>
          }
        />
      </View>
    );
  }

  const processingCount = scans.filter(
    s => s.status === 'waiting' || s.status === 'processing',
  ).length;

  return (
    <FlatList
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
      data={scans}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={3}
      windowSize={5}
      ListHeaderComponent={
        <View style={styles.header}>
          <Card style={styles.card}>
            <Input
              label="Sinif (məcburi)"
              placeholder="məs. 9A"
              maxLength={20}
              value={sinif}
              onChangeText={setSinif}
              onBlur={() => commitClass(sinif)}
              autoCapitalize="characters"
              hint={
                cls
                  ? `Kartlar ${cls} sinfinə yazılacaq. Siyahıda artıq olan kartlar öz sinfində qalır.`
                  : 'Əvvəlcə sinfi yazın — sinif yazılmadan kart əlavə etmək olmur.'
              }
            />
            {knownClasses.length > 0 ? (
              <View style={styles.row}>
                {knownClasses.slice(0, 12).map(item => (
                  <Chip
                    key={item}
                    active={cls === item}
                    onPress={() => commitClass(item)}
                  >
                    {item}
                  </Chip>
                ))}
              </View>
            ) : null}
            <View style={styles.row}>
              <Button
                icon="camera"
                disabled={!cls}
                style={styles.flex}
                fullWidth
                onPress={shootSequence}
              >
                Şəkil çək
              </Button>
              <Button
                icon="image-multiple"
                variant="secondary"
                disabled={!cls}
                style={styles.flex}
                fullWidth
                onPress={pickFromGallery}
              >
                Qalereya
              </Button>
            </View>
            <QuotaNote feature="card" />
            <Button
              size="sm"
              variant="ghost"
              icon="pencil-plus-outline"
              disabled={!cls}
              onPress={addManual}
            >
              Kartı əllə daxil et (AI-sız)
            </Button>
            <AppText variant="caption" tone="muted">
              İstənilən kart olar: Word cavab kartı və ya cavabları dairəyə
              alınmış test vərəqi. Kartı düz, yaxşı işıqda və bütöv çəkin. Səhv
              oxunubsa, qabarcığa toxunub düzəldin. Açıq sualı AI yalnız siz "AI
              ilə yoxla" basanda yoxlayır; balı əllə də yaza bilərsiniz.
            </AppText>
          </Card>
          {scans.length > 0 ? (
            <View style={styles.row}>
              <Button
                icon="content-save-all"
                loading={bulkSaving}
                disabled={pending.length === 0}
                onPress={saveAll}
              >
                {`Hamısını saxla${
                  pending.length ? ` (${pending.length})` : ''
                }`}
              </Button>
              <Button variant="secondary" onPress={clearAll}>
                Təmizlə
              </Button>
              {processingCount > 0 ? (
                <AppText variant="small" tone="muted">
                  {processingCount} kart oxunur…
                </AppText>
              ) : null}
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icon="camera-document"
          title="Hələ kart yoxdur"
          text="Şagird kartlarının şəklini çəkin və ya qalereyadan seçin."
        />
      }
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { gap: spacing.md, marginBottom: spacing.lg },
  card: { gap: spacing.md },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  separator: { height: spacing.md },
});
