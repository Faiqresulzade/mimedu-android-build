import type { FilterOption } from '../components/catalog/FilterSheet';
import type { ResourceType } from '../types';
import { ALL_FILTER, ALL_GRADES, GRADES, RESOURCE_TYPE_OPTIONS, SUBJECTS, subjectLabel } from './constants';

/** Filtr seçimlərində "hamısı" `null` ilə ifadə olunur — sorğuya göndərilmir. */
export const subjectOptions: FilterOption<string | null>[] = [
  { value: null, label: ALL_FILTER },
  ...SUBJECTS.map(subject => ({ value: subject, label: subjectLabel(subject) })),
];

export const gradeOptions: FilterOption<number | null>[] = [
  { value: null, label: ALL_GRADES },
  ...GRADES.map(grade => ({ value: grade, label: String(grade) })),
];

export const resourceTypeOptions: FilterOption<ResourceType | null>[] = [
  { value: null, label: ALL_FILTER },
  ...RESOURCE_TYPE_OPTIONS,
];

export const paidOptions: FilterOption<boolean | null>[] = [
  { value: null, label: ALL_FILTER },
  { value: false, label: 'Pulsuz' },
  { value: true, label: 'Ödənişli' },
];

/** "Riyaziyyat · 5-ci sinif · 12 resurs" */
export function filterSummary(
  subject: string | null,
  grade: number | null,
  count: number,
  noun: string,
): string {
  return [
    subject ?? 'Bütün fənlər',
    grade === null ? 'bütün siniflər' : `${grade}-ci sinif`,
    `${count} ${noun}`,
  ].join(' · ');
}
