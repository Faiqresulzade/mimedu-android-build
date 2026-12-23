import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import JSZip from 'jszip';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { examsApi, type UploadFile } from '../../api';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useKsqQuota } from '../../hooks/useKsqQuota';
import { WEB_ORIGIN } from '../../lib/constants';
import { ExamDocxError, readExamDocx } from '../../lib/examDocx';
import { mimeFor } from '../../lib/files';
import { openUrl } from '../../lib/openLink';
import { pickDocx, pickImages, takePhoto } from '../../lib/pickImages';
import { isUnanswered, openFields, type DraftQuestion } from '../../lib/teacherExamDraft';
import { fonts, palette, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText, Button, Card, ErrorNote } from '../ui';

/** Serverdəki AiLimits:MaxExamImportImages ilə eyni. */
const MAX_PAGES = 8;

interface Source {
  images: UploadFile[];
  text?: string;
  picture: (no: number) => Promise<UploadFile | null>;
}

async function wordSource(file: UploadFile): Promise<Source> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(String(await ReactNativeBlobUtil.fs.readFile(file.uri, 'base64')), { base64: true });
  } catch {
    throw new ExamDocxError('Bu, Word (.docx) faylı deyil. Köhnə .doc faylını Word-də .docx kimi saxlayın.');
  }
  const { text, pictures } = await readExamDocx(zip);
  return {
    images: [],
    text,
    picture: async no => {
      const path = pictures[no];
      const data = path ? await zip.file(path)?.async('base64') : null;
      if (!data) return null;
      const name = `sual-sekli-${no}.${path.split('.').pop()!.toLowerCase()}`;
      const target = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${name}`;
      await ReactNativeBlobUtil.fs.writeFile(target, data, 'base64');
      return { uri: `file://${target}`, name, type: mimeFor(name) };
    },
  };
}

/** Hazır testi (Word, səhifə şəkilləri) AI oxuyur, suallar siyahıya düşür — müəllim yoxlayıb saxlayır. */
export function ExamImportCard({ onImport }: { onImport: (questions: Omit<DraftQuestion, 'key'>[]) => void }) {
  const { app } = useAppTheme();
  const { quota, refresh, canUse } = useKsqQuota();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string[]>([]);
  /** Kamera ilə çəkilən səhifələr — hamısı bir sorğuda gedir. */
  const [photos, setPhotos] = useState<UploadFile[]>([]);

  const mine = quota?.features.find(item => item.feature === 'examImport');
  const disabled = status !== null || !canUse('examImport');

  async function run(prepare: () => Promise<Source>) {
    setError(null);
    setResult([]);
    setStatus('Fayl hazırlanır…');
    try {
      const source = await prepare();
      setStatus('AI oxuyur. 1–2 dəqiqə çəkə bilər, tətbiqi bağlamayın…');
      const data = await examsApi.aiImport(source.images, source.text);

      setStatus('Suallar yerləşdirilir…');
      const questions: Omit<DraftQuestion, 'key'>[] = [];
      for (const item of data.questions) {
        let image: DraftQuestion['image'] = null;
        try {
          const file = item.pictureNo === null ? null : await source.picture(item.pictureNo);
          const uploaded = file && (await examsApi.uploadImage(file));
          if (uploaded) image = { path: uploaded.imagePath, url: uploaded.imageUrl };
        } catch {
          // Şəkil köçmədisə sual «şəkil çatmır» qeydi ilə düşür.
        }
        questions.push({
          questionText: item.questionText,
          options: item.options,
          correctOptionIndex: item.correctOptionIndex ?? -1,
          ...openFields(item),
          image,
          ...(item.hasPicture && !image ? { needsImage: true } : {}),
        });
      }
      onImport(questions);
      setPhotos([]);

      const unanswered = questions.filter(isUnanswered).length;
      const noImage = questions.filter(item => item.needsImage).length;
      setResult(
        [
          `${questions.length} sual aşağıdakı siyahıya əlavə olundu. AI səhv oxuya bilər, hər sualı yoxlayın.`,
          unanswered > 0 && `${unanswered} sualda cavab açarı tapılmadı: düzgün cavabı özünüz işarələyin və ya yazın.`,
          noImage > 0 && `${noImage} sualda şəkil çatmır: «Düzəlt» basıb əlavə edin.`,
          data.skippedOpen > 0 &&
            `${data.skippedOpen} sual götürülmədi: həllini yazmaq tələb olunur, sistem belə cavabı yoxlaya bilmir.`,
          data.note && `AI-ın qeydi: ${data.note}`,
        ].filter((line): line is string => Boolean(line)),
      );
    } catch (err) {
      setError(err instanceof ExamDocxError ? err.message : apiErrorMessage(err, 'Fayl oxunmadı. Yenidən cəhd edin.'));
    } finally {
      setStatus(null);
      refresh();
    }
  }

  async function chooseWord() {
    const [file] = await pickDocx(false);
    if (file) await run(() => wordSource(file));
  }

  async function addPhotos(source: 'camera' | 'gallery') {
    const files = source === 'camera' ? await takePhoto() : await pickImages(MAX_PAGES - photos.length);
    setPhotos(current => [...current, ...files].slice(0, MAX_PAGES));
  }

  return (
    <Card style={styles.card}>
      <AppText variant="h3">Testiniz hazırdır?</AppText>
      <AppText variant="small" tone="muted">
        Word faylını və ya səhifələrin şəklini seçin. AI qapalı, məsələ, seçim və uyğunluq suallarını özü yerləşdirəcək.
        Cavab açarı ayrı səhifədədirsə, onun şəklini də birlikdə seçin.
      </AppText>
      <View style={styles.row}>
        <Button size="sm" icon="file-word-outline" disabled={disabled} onPress={chooseWord}>
          Word
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon="image-plus"
          disabled={disabled || photos.length >= MAX_PAGES}
          onPress={() => addPhotos('gallery')}
        >
          Şəkil
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon="camera"
          disabled={disabled || photos.length >= MAX_PAGES}
          onPress={() => addPhotos('camera')}
        >
          Kamera
        </Button>
      </View>
      {photos.length > 0 && !status ? (
        <View style={styles.row}>
          <Button
            size="sm"
            disabled={disabled}
            onPress={() => run(async () => ({ images: photos, picture: async () => null }))}
          >
            {`${photos.length} səhifəni oxut`}
          </Button>
          <Button size="sm" variant="ghost" onPress={() => setPhotos([])}>
            Təmizlə
          </Button>
        </View>
      ) : null}
      {status ? <AppText style={[styles.status, { color: app.primary }]}>{status}</AppText> : null}

      {quota?.globalPaused ? (
        <AppText variant="small" style={styles.warn}>
          AI {quota.budgetPaused ? 'gələn ayın 1-nə qədər' : 'sabaha qədər'} dayandırılıb. Sualları əllə yaza
          bilərsiniz.
        </AppText>
      ) : !canUse('examImport') ? (
        <AppText variant="small" style={styles.warn}>
          Bu ayın limiti bitdi, gələn ayın 1-də yenilənəcək. Sualları əllə yaza bilərsiniz.
        </AppText>
      ) : mine && !quota?.unlimited ? (
        <AppText variant="caption" tone="muted">
          Bu ay qalan oxunuş: {mine.remaining}/{mine.limit}
        </AppText>
      ) : null}
      <Button size="sm" variant="ghost" onPress={() => openUrl(`${WEB_ORIGIN}/panel/sinaqlarim/yeni`)}>
        PDF faylını saytda seçin
      </Button>
      <ErrorNote message={error} />
      {result.length > 0 ? (
        <View style={[styles.result, { backgroundColor: app.chipBg }]}>
          {result.map(line => (
            <AppText key={line} variant="small">
              {line}
            </AppText>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  status: { fontFamily: fonts.semibold, fontSize: 14 },
  warn: { color: palette.paid.text },
  result: { borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
});
