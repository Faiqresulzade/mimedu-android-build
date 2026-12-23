import { Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';
import { API_BASE, api, getAccessToken } from '../api/client';

const MIME_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  csv: 'text/csv',
  webp: 'image/webp',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export function mimeFor(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return MIME_TYPES[ext] ?? 'application/octet-stream';
}

/** Fayl sistemində problem yaradan simvolları təmizləyir (Azərbaycan hərfləri qalır). */
export function safeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'fayl';
}

export interface DownloadedFile {
  path: string;
  mime: string;
  /** Android 10+ Downloads qovluğuna köçürülübsə true. */
  savedToDownloads: boolean;
}

/**
 * Faylı keşə yükləyir, Android-də ictimai Downloads/MIMEDU qovluğuna da köçürür.
 * Downloads-a köçürmə alınmasa da fayl keşdə qalır və açıla bilir.
 */
export async function downloadFile(
  url: string,
  fileName: string,
  headers: Record<string, string> = {},
  toDownloads = true,
): Promise<DownloadedFile> {
  const name = safeFileName(fileName);
  const mime = mimeFor(name);
  const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${Date.now()}-${name}`;

  const response = await ReactNativeBlobUtil.config({ path }).fetch('GET', url, headers);
  const status = response.info().status;
  if (status >= 400) {
    // Xəta cavabı da fayl kimi yazılır — serverin izahını oxuyuruq.
    const message = await ReactNativeBlobUtil.fs
      .readFile(path, 'utf8')
      .then((body) => (JSON.parse(String(body)) as { message?: string }).message)
      .catch(() => undefined);
    await ReactNativeBlobUtil.fs.unlink(path).catch(() => undefined);
    throw new Error(message ?? (status === 404 ? 'Fayl tapılmadı.' : 'Fayl endirilmədi.'));
  }

  let savedToDownloads = false;
  if (toDownloads && Platform.OS === 'android' && Number(Platform.Version) >= 29) {
    try {
      await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
        { name, parentFolder: 'MIMEDU', mimeType: mime },
        'Download',
        path,
      );
      savedToDownloads = true;
    } catch {
      // MediaStore əlçatan deyilsə fayl yalnız keşdən açılır.
    }
  }

  return { path, mime, savedToDownloads };
}

/**
 * Giriş tələb edən fayl (`/api/v1` yolu). Endirmə axios-dan kənar getdiyi üçün əvvəlcə
 * token yenilənir — köhnəlmiş token-lə 401 alınmasın.
 */
export async function downloadProtected(path: string, fileName: string): Promise<DownloadedFile> {
  await api.get('/auth/me');
  return downloadFile(`${API_BASE}${path}`, fileName, { Authorization: `Bearer ${getAccessToken()}` });
}

/**
 * Məxfi sənəd (məs. müəllimin diplomu): yalnız tətbiqin keşinə yazılır, Downloads-a köçürülmür.
 * Baxılandan sonra `deletePrivate` ilə silinməlidir.
 */
export async function downloadPrivate(path: string): Promise<{ path: string; mime: string }> {
  await api.get('/auth/me');
  const target = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/sened-${Date.now()}`;
  const response = await ReactNativeBlobUtil.config({ path: target }).fetch('GET', `${API_BASE}${path}`, {
    Authorization: `Bearer ${getAccessToken()}`,
  });
  const { status, headers } = response.info();
  if (status >= 400) {
    deletePrivate(target);
    throw new Error(status === 404 ? 'Sənəd tapılmadı.' : 'Sənəd açılmadı.');
  }
  const type = Object.entries(headers).find(([name]) => name.toLowerCase() === 'content-type')?.[1];
  return { path: target, mime: String(type ?? 'image/jpeg').split(';')[0].trim() };
}

export function deletePrivate(path: string) {
  ReactNativeBlobUtil.fs.unlink(path).catch(() => undefined);
}

/** Base64 məzmunu (məs. Word) keşdə fayl kimi yazır və paylaşma pəncərəsini açır. */
export async function shareBase64File(base64: string, fileName: string) {
  const name = safeFileName(fileName);
  const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${name}`;
  await ReactNativeBlobUtil.fs.writeFile(path, base64, 'base64');
  await shareFile({ path, mime: mimeFor(name) }, name);
}

/** Faylı sistem viewer-ində açır; uyğun tətbiq yoxdursa paylaşma pəncərəsi göstərilir. */
export async function openFile(file: { path: string; mime: string }): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await ReactNativeBlobUtil.android.actionViewIntent(file.path, file.mime);
      return;
    } catch {
      // Viewer yoxdursa share sheet.
    }
  }
  await shareFile(file);
}

export async function shareFile(file: { path: string; mime: string }, title?: string) {
  await Share.open({
    url: `file://${file.path}`,
    type: file.mime,
    title,
    failOnCancel: false,
  });
}

/** Mətn məzmununu (məs. CSV) keşdə fayl kimi yazır və paylaşma pəncərəsini açır. */
export async function shareTextFile(content: string, fileName: string) {
  const name = safeFileName(fileName);
  const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${name}`;
  await ReactNativeBlobUtil.fs.writeFile(path, content, 'utf8');
  await shareFile({ path, mime: mimeFor(name) }, name);
}
