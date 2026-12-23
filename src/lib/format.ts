import type { ResourceType, TrainingFormat } from '../types';
import dayjs from 'dayjs';
import 'dayjs/locale/az';

dayjs.locale('az');

/**
 * Hermes-in Android-dəki Intl-i az-AZ locale-ni tam dəstəkləmir (ayırıcı vergül, ay adları
 * ingiliscə çıxır). Ona görə veb-dəki `Intl` nəticəsi əl ilə və dayjs (az) ilə təkrarlanır.
 */

/** Min ayırıcısı ilə: 1240 → "1 240" */
export function formatNumber(value: number): string {
  const [whole, fraction] = String(Math.abs(value)).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${value < 0 ? '-' : ''}${grouped}${fraction ? `.${fraction}` : ''}`;
}

/** Qiymət: 120 → "120 ₼", 35.5 → "35,5 ₼" */
export function formatPrice(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const text = Number.isInteger(rounded)
    ? formatNumber(rounded)
    : formatNumber(rounded).replace('.', ',');
  return `${text} ₼`;
}

/** "+994501234567" → "+994 50 123 45 67" */
export function formatPhone(phone: string): string {
  const match = /^\+994(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  return match ? `+994 ${match.slice(1).join(' ')}` : phone.replace(/^(\+\d{2,3})(\d+)$/, '$1 $2');
}

/** "14 mart 2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = dayjs(iso);
  if (!date.isValid()) return '—';
  return date.format('D MMMM YYYY');
}

/** "14 mart 2026, 16:00" */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = dayjs(iso);
  if (!date.isValid()) return '—';
  return date.format('D MMMM YYYY, HH:mm');
}

/** "Nigar Əliyeva" → "NƏ" */
export function initials(fullName: string | null | undefined): string {
  if (!fullName) return '?';
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export const resourceTypeLabels: Record<ResourceType, string> = {
  WorkSheet: 'İş vərəqi',
  Presentation: 'Təqdimat',
  Test: 'Test',
  MethodGuide: 'Metodik vəsait',
  Video: 'Video dərs',
  ExternalLink: 'Xarici link',
};

export const trainingFormatLabels: Record<TrainingFormat, string> = {
  Live: 'Canlı',
  Online: 'Onlayn',
  Video: 'Video',
  Hybrid: 'Hibrid',
};

export const trainingFormatClasses: Record<TrainingFormat, string> = {
  Live: 'bg-live-bg text-live-text',
  Online: 'bg-online-bg text-online-text',
  Video: 'bg-video-bg text-video-text',
  Hybrid: 'bg-paid-bg text-paid-text',
};

export function resourceTypeLabel(type: ResourceType): string {
  return resourceTypeLabels[type] ?? type;
}

export function trainingFormatLabel(format: TrainingFormat): string {
  return trainingFormatLabels[format] ?? format;
}

/** Azərbaycan böyük hərfləri: i → İ, ı → I (Hermes `toLocaleUpperCase('az')`-a etibar etmirik). */
export function upperAz(text: string): string {
  return text.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
}
