import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import { launchCamera, launchImageLibrary, type Asset, type ImagePickerResponse } from 'react-native-image-picker';
import type { UploadFile } from '../api';
import { KSQ_IMAGE_MAX_SIDE, KSQ_IMAGE_QUALITY } from './ksq';
import { ensureCameraPermission } from './permissions';
import { toast } from './toast';

/** AI-a gedən bütün şəkillər: uzun tərəf 1600 px, JPEG 80% (saytdakı kimi). */
export const PICKER_OPTIONS = {
  mediaType: 'photo',
  maxWidth: KSQ_IMAGE_MAX_SIDE,
  maxHeight: KSQ_IMAGE_MAX_SIDE,
  quality: KSQ_IMAGE_QUALITY,
  includeBase64: false,
} as const;

export const toUploadFile = (asset: Asset): UploadFile => ({
  uri: asset.uri!,
  name: asset.fileName ?? 'sekil.jpg',
  type: asset.type ?? 'image/jpeg',
});

function filesFrom(result: ImagePickerResponse): UploadFile[] {
  if (result.errorCode) {
    toast(result.errorCode === 'camera_unavailable' ? 'Bu cihazda kamera yoxdur.' : 'Şəkil alınmadı.', 'error');
  }
  return (result.assets ?? []).filter(asset => asset.uri).map(toUploadFile);
}

/** Kamera ilə bir şəkil; imtina edilsə boş siyahı. */
export async function takePhoto(): Promise<UploadFile[]> {
  if (!(await ensureCameraPermission())) return [];
  return filesFrom(await launchCamera({ ...PICKER_OPTIONS, saveToPhotos: false, cameraType: 'back' }));
}

export async function pickImages(limit: number): Promise<UploadFile[]> {
  return filesFrom(await launchImageLibrary({ ...PICKER_OPTIONS, selectionLimit: limit }));
}

const POSTER_MAX_MB = 5;

/** Təlim/qovluq posteri: keyfiyyət yüksək, ölçü 5 MB-a qədər. İmtina edilsə null. */
export async function pickPoster(): Promise<UploadFile | null> {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: 1,
    maxWidth: 2160,
    maxHeight: 2700,
    quality: 0.9,
  });
  const asset = result.assets?.[0];
  if (!asset?.uri) return null;
  if (asset.fileSize && asset.fileSize > POSTER_MAX_MB * 1024 * 1024) {
    toast(`Şəklin ölçüsü ${POSTER_MAX_MB} MB-dan çox ola bilməz.`, 'error');
    return null;
  }
  return toUploadFile(asset);
}

/** Word (.docx) faylları. */
export async function pickDocx(multiple = true): Promise<UploadFile[]> {
  try {
    const files = await pick({ type: [types.docx], allowMultiSelection: multiple });
    return files.map(file => ({ uri: file.uri, name: file.name ?? 'sened.docx', type: file.nativeType ?? types.docx }));
  } catch (error) {
    if (!isErrorWithCode(error) || error.code !== errorCodes.OPERATION_CANCELED) toast('Fayl seçilmədi.', 'error');
    return [];
  }
}
