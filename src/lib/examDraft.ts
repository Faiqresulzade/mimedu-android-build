import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Sınaq cavablarının lokal qaralaması — tətbiq çöksə/bağlansa seçimlər itməsin.
 * Açar cəhdə bağlıdır; təqdim edildikdən sonra silinir.
 */
const key = (attemptId: string) => `mimedu.examDraft.${attemptId}`;

/** Qapalı sualda variantın yeri, açıqda yazılan mətn. */
export type ExamDraft = Record<string, number | string>;

export async function loadExamDraft(attemptId: string): Promise<ExamDraft> {
  try {
    const raw = await AsyncStorage.getItem(key(attemptId));
    return raw ? (JSON.parse(raw) as ExamDraft) : {};
  } catch {
    return {};
  }
}

export async function saveExamDraft(attemptId: string, answers: ExamDraft): Promise<void> {
  try {
    await AsyncStorage.setItem(key(attemptId), JSON.stringify(answers));
  } catch {
    // Qaralama yalnız ehtiyat üçündür.
  }
}

export async function clearExamDraft(attemptId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key(attemptId));
  } catch {
    // ignore
  }
}
