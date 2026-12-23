import AsyncStorage from '@react-native-async-storage/async-storage';

/** Son yoxlanan sinif — növbəti dəfə yazmaq lazım olmasın, nəticələr də onunla açılsın. */
export const KSQ_LAST_CLASS_KEY = 'ksq_last_class';
export const KSQ_LANG_KEY = 'ksq_analysis_lang';

const mergeKey = (id: string) => `ksq_merge_${id}`;

/** Seçilmiş testlə birləşdirilən digər testlər (A və B ayrı saxlanıbsa). */
export async function readMerge(id: string): Promise<string[]> {
  try {
    const raw = JSON.parse((await AsyncStorage.getItem(mergeKey(id))) ?? '[]');
    return Array.isArray(raw) ? raw.filter(item => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function writeMerge(id: string, ids: string[]) {
  const done = ids.length
    ? AsyncStorage.setItem(mergeKey(id), JSON.stringify(ids))
    : AsyncStorage.removeItem(mergeKey(id));
  done.catch(() => undefined);
}
