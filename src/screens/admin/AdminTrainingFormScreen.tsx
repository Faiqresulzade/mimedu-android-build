import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fileUrl, trainingsApi, type UploadFile } from '../../api';
import { AppText, Button, Card, ErrorNote, Input, Select } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { Poster } from '../../components/Poster';
import { QueryState } from '../../components/QueryState';
import { StatusLines, type AiStatus } from '../../components/ksq/StatusLines';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { fromIsoDate, toIsoDate } from '../../lib/dateInput';
import { downloadFile } from '../../lib/files';
import { restoreLines } from '../../lib/multiline';
import { pickPoster } from '../../lib/pickImages';
import { queryKeys } from '../../lib/queryKeys';
import { parseDecimal } from '../../lib/selectOptions';
import { toast } from '../../lib/toast';
import { buildDurationLabel, daysBetween, daysFromLabel } from '../../lib/trainingDuration';
import { radius, spacing } from '../../theme';
import type { TrainingDetail, TrainingFormat } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

const FORMATS: { value: TrainingFormat; label: string }[] = [
  { value: 'Live', label: 'Canlı' },
  { value: 'Online', label: 'Onlayn' },
  { value: 'Video', label: 'Video' },
  { value: 'Hybrid', label: 'Hibrid' },
];

/** Yeni təlim və ya mövcud təlimin redaktəsi (poster və AI proqram təklifi ilə). */
export function AdminTrainingFormScreen({ navigation, route }: RootStackScreenProps<'AdminTrainingForm'>) {
  const id = route.params?.id;
  const query = useQuery({
    queryKey: ['admin', 'training', id],
    queryFn: () => trainingsApi.get(id!),
    enabled: Boolean(id),
    staleTime: 0,
    gcTime: 0,
    refetchOnReconnect: false,
  });
  if (id && !query.data) {
    return (
      <FormScreen>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="Təlim yüklənmədi."
        />
      </FormScreen>
    );
  }
  return <TrainingForm training={query.data} onDone={() => navigation.goBack()} />;
}

function TrainingForm({ training, onDone }: { training?: TrainingDetail; onDone: () => void }) {
  const client = useQueryClient();
  const [name, setName] = useState(training?.name ?? '');
  const [description, setDescription] = useState(training ? restoreLines(training.description) : '');
  const [format, setFormat] = useState<TrainingFormat>(training?.format ?? 'Online');
  const [price, setPrice] = useState(String(training?.price ?? 0));
  const [start, setStart] = useState(fromIsoDate(training?.startDate));
  const [end, setEnd] = useState(fromIsoDate(training?.endDate));
  const [seatLimit, setSeatLimit] = useState(training?.seatLimit ? String(training.seatLimit) : '');
  const [syllabus, setSyllabus] = useState(
    (training?.syllabus ?? [])
      .slice()
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map(item => item.text)
      .join('\n'),
  );

  // Müddət: gün × gündəlik saat. Toxunulmasa əvvəlki etiket (məs. "18 dərs") olduğu kimi qalır.
  const [duration, setDuration] = useState({
    metaLabel: training?.metaLabel ?? '',
    durationHours: training?.durationHours ?? 0,
  });
  const [days, setDays] = useState(() => {
    const known = training && (daysFromLabel(training.metaLabel) ?? daysBetween(training.startDate, training.endDate));
    return known ? String(known) : '';
  });
  const [perDay, setPerDay] = useState(() =>
    days && training?.durationHours
      ? String(Math.round((training.durationHours / Number(days)) * 100) / 100).replace('.', ',')
      : '',
  );

  const [posterUrl, setPosterUrl] = useState(training?.posterUrl ?? null);
  const [poster, setPoster] = useState<UploadFile | null>(null);
  const [status, setStatus] = useState<AiStatus>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function updateDuration(nextDays: string, nextPerDay: string) {
    setDays(nextDays);
    setPerDay(nextPerDay);
    const total = Math.round(Number(nextDays) * parseDecimal(nextPerDay));
    setDuration(
      Number(nextDays) >= 1 && total >= 1
        ? { metaLabel: buildDurationLabel(Number(nextDays), total), durationHours: total }
        : { metaLabel: '', durationHours: 0 },
    );
  }

  /** Tarixlər tam yazılanda gün sayı özü dolur. */
  function changeDates(nextStart: string, nextEnd: string) {
    setStart(nextStart);
    setEnd(nextEnd);
    const known = daysBetween(toIsoDate(nextStart), toIsoDate(nextEnd));
    if (known && (nextEnd.trim() === '' || toIsoDate(nextEnd)) && String(known) !== days) {
      updateDuration(String(known), perDay);
    }
  }

  /** Saytdakı poster də AI-a göstərilir; oxunmursa proqram yalnız ad və təsvirə görə yaradılır. */
  async function savedPoster(): Promise<UploadFile | null> {
    if (!posterUrl) return null;
    try {
      const fileName = posterUrl.split('/').pop() || 'poster.jpg';
      const file = await downloadFile(fileUrl(posterUrl), fileName, {}, false);
      return { uri: `file://${file.path}`, name: fileName, type: file.mime };
    } catch {
      return null;
    }
  }

  /** Təklif yalnız xanaya yazılır — admin baxıb düzəldir, sonra təlimi saxlayır. */
  async function suggest(file: UploadFile | null = poster) {
    if (name.trim().length < 3 && description.trim().length < 10 && !file) {
      setStatus({ lines: [{ text: 'Əvvəlcə təlimin adını və təsvirini yazın və ya poster seçin.', warn: true }] });
      return;
    }
    setStatus({ lines: [{ text: 'Proqram hazırlanır…' }], busy: true });
    try {
      const result = await trainingsApi.suggestSyllabus(
        {
          name: name.trim(),
          description: description.trim(),
          format,
          metaLabel: duration.metaLabel,
          durationHours: duration.durationHours || undefined,
        },
        file ?? (await savedPoster()),
      );
      const note = result.qeyd ? ` ${result.qeyd}` : '';
      if (!result.items.length) {
        setStatus({ lines: [{ text: result.qeyd || 'Məlumat azdır. Təsviri genişləndirin və ya əllə yazın.', warn: true }] });
        return;
      }
      setSyllabus(result.items.join('\n'));
      setStatus({ lines: [{ text: `AI ${result.items.length} maddə təklif etdi. Yoxlayıb düzəldin, sonra saxlayın.${note}` }] });
    } catch (err) {
      setStatus({ lines: [{ text: apiErrorMessage(err, 'Proqram yaradılmadı, yenidən cəhd edin.'), warn: true }] });
    }
  }

  async function choosePoster() {
    const file = await pickPoster();
    if (!file) return;
    setPoster(file);
    if (!syllabus.trim() && (name.trim() || description.trim())) suggest(file);
  }

  async function removePoster() {
    if (poster) return setPoster(null);
    if (!training || !(await confirm('Poster silinsin?', training.name, 'Sil'))) return;
    try {
      await trainingsApi.removePoster(training.id);
      setPosterUrl(null);
      client.invalidateQueries({ queryKey: queryKeys.trainings });
      toast('Poster silindi.');
    } catch (err) {
      toast(apiErrorMessage(err, 'Poster silinmədi.'), 'error');
    }
  }

  async function save() {
    setError(null);
    const startDate = start.trim() ? toIsoDate(start) : null;
    const endDate = end.trim() ? toIsoDate(end) : null;
    const priceValue = parseDecimal(price || '0');
    if (name.trim().length < 5) return setError('Təlimin adı ən azı 5 simvol olsun.');
    if (!description.trim()) return setError('Təsvir yazın.');
    if (!Number.isFinite(priceValue) || priceValue < 0) return setError('Qiyməti düzgün yazın.');
    if ((start.trim() && !startDate) || (end.trim() && !endDate)) {
      return setError('Tarixi gün.ay.il kimi yazın, məs. 25.12.2026.');
    }
    if (endDate && (!startDate || endDate < startDate)) {
      return setError('Bitmə tarixi başlama tarixindən əvvəl ola bilməz.');
    }
    if (!duration.metaLabel || !duration.durationHours) {
      return setError('Təlimin neçə gün və gündə neçə saat olduğunu yazın.');
    }
    if (format === 'Live' && !seatLimit.trim()) return setError('Canlı təlim üçün yer sayı məcburidir.');

    const payload = {
      name: name.trim(),
      format,
      description: description.trim(),
      price: priceValue,
      durationHours: duration.durationHours,
      metaLabel: duration.metaLabel,
      seatLimit: seatLimit.trim() ? Number(seatLimit) : null,
      startDate,
      endDate,
      syllabus: syllabus
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean),
    };

    setSaving(true);
    try {
      const saved = training ? await trainingsApi.update(training.id, payload) : await trainingsApi.create(payload);
      let message = training ? 'Təlim yeniləndi.' : 'Təlim yaradıldı.';
      if (poster) {
        try {
          await trainingsApi.uploadPoster(saved.id, poster);
        } catch (err) {
          // Təlim saxlanıb — poster sonradan da yüklənə bilər.
          message = `${message} Amma poster yüklənmədi: ${apiErrorMessage(err, 'yenidən cəhd edin.')}`;
        }
      }
      client.invalidateQueries({ queryKey: queryKeys.trainings });
      toast(message, 'success');
      onDone();
    } catch (err) {
      setError(apiErrorMessage(err, 'Təlim saxlanmadı.'));
      setSaving(false);
    }
  }

  return (
    <FormScreen>
      <Card style={styles.card}>
        <Input label="Ad" value={name} onChangeText={setName} />
        <Input
          label="Təsvir"
          multiline
          value={description}
          onChangeText={setDescription}
          style={styles.area}
          hint="Yeni sətirlər saytda da elə görünəcək."
        />
        <Select label="Format" value={format} options={FORMATS} onChange={setFormat} />
        <Input label="Qiymət (₼)" keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
        <View style={styles.split}>
          <View style={styles.flex}>
            <Input
              label="Başlama tarixi"
              placeholder="25.12.2026"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              value={start}
              onChangeText={value => changeDates(value, end)}
            />
          </View>
          <View style={styles.flex}>
            <Input
              label="Bitmə tarixi"
              placeholder="26.12.2026"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              value={end}
              onChangeText={value => changeDates(start, value)}
            />
          </View>
        </View>
        <View style={styles.split}>
          <View style={styles.flex}>
            <Input
              label="Neçə gün"
              keyboardType="number-pad"
              placeholder="5"
              value={days}
              onChangeText={value => updateDuration(value, perDay)}
            />
          </View>
          <View style={styles.flex}>
            <Input
              label="Gündə neçə saat"
              keyboardType="decimal-pad"
              placeholder="2"
              value={perDay}
              onChangeText={value => updateDuration(days, value)}
            />
          </View>
        </View>
        <AppText variant="small" tone="muted">
          {duration.metaLabel && duration.durationHours
            ? `Saytda: ${duration.metaLabel}. Sertifikatda: ${duration.durationHours} saat.`
            : 'Gün və gündəlik saatı yazın — ümumi saat özü hesablanacaq.'}
        </AppText>
        <Input
          label="Yer sayı"
          keyboardType="number-pad"
          value={seatLimit}
          onChangeText={setSeatLimit}
          hint={
            format === 'Live'
              ? 'Canlı təlimdə məcburidir.'
              : `Boş = limitsiz.${training?.seatsTaken ? ` Ən azı ${training.seatsTaken}.` : ''}`
          }
        />
      </Card>

      <Card style={styles.card}>
        <AppText variant="h3">Poster</AppText>
        {poster ? (
          <Image source={{ uri: poster.uri }} resizeMode="contain" style={styles.preview} />
        ) : posterUrl ? (
          <View style={styles.poster}>
            <Poster key={posterUrl} path={posterUrl} name={name} />
          </View>
        ) : (
          <AppText variant="small" tone="muted">
            Poster istəyə bağlıdır. Şaquli 4:5 (məs. 1080×1350), maks. 5 MB.
          </AppText>
        )}
        <View style={styles.row}>
          <Button size="sm" variant="secondary" icon="image" onPress={choosePoster}>
            {poster || posterUrl ? 'Posteri dəyiş' : 'Poster seç'}
          </Button>
          {poster || posterUrl ? (
            <Button size="sm" variant="ghost" onPress={removePoster}>
              Posteri sil
            </Button>
          ) : null}
        </View>
      </Card>

      <Card style={styles.card}>
        <Input
          label="Proqram (hər sətir bir maddə)"
          multiline
          editable={!status?.busy}
          value={syllabus}
          onChangeText={setSyllabus}
          style={styles.area}
          hint="Boş qalsa, təlim səhifəsində «Proqram» bölməsi göstərilmir."
        />
        <Button size="sm" variant="secondary" icon="creation" loading={status?.busy} onPress={() => suggest()}>
          {syllabus.trim() ? 'AI ilə yenidən yarat' : 'Proqramı AI ilə yarat'}
        </Button>
        <StatusLines status={status} />
      </Card>

      <ErrorNote message={error} />
      <Button fullWidth loading={saving} onPress={save}>
        {training ? 'Yadda saxla' : 'Təlimi yarat'}
      </Button>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  area: { minHeight: 120, textAlignVertical: 'top' },
  split: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  poster: { width: 180 },
  preview: { width: 180, aspectRatio: 4 / 5, borderRadius: radius.md },
});
