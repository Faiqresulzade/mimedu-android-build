import type { SelectOption } from '../components/ui/Select';
import type { ResourceType } from '../types';
import { FILE_RESOURCE_TYPE_OPTIONS, GRADES, LINK_RESOURCE_TYPE_OPTIONS, SUBJECTS, subjectLabel } from './constants';

export const subjectSelect: SelectOption<string>[] = SUBJECTS.map(subject => ({ value: subject, label: subjectLabel(subject) }));

export const gradeSelect: SelectOption<number>[] = GRADES.map(grade => ({ value: grade, label: `${grade}-ci sinif` }));

export const optionalGradeSelect: SelectOption<number | null>[] = [
  { value: null, label: 'Sinif göstərilməsin' },
  ...gradeSelect,
];

/** Veb-dəki `<optgroup>` bölgüsü: fayl yüklənən və link saxlanan tiplər. */
export const resourceTypeSelect: SelectOption<ResourceType>[] = [
  ...FILE_RESOURCE_TYPE_OPTIONS.map(option => ({ ...option, group: 'Fayl yüklənir' })),
  ...LINK_RESOURCE_TYPE_OPTIONS.map(option => ({ ...option, group: 'Link saxlanılır' })),
];

/** "3,5" və ya "3.5" → 3.5; boş/yanlış → NaN */
export function parseDecimal(text: string): number {
  return Number(text.replace(',', '.').trim());
}
