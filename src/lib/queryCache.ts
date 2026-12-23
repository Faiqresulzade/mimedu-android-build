import AsyncStorage from '@react-native-async-storage/async-storage';
import { dehydrate, hydrate, type DehydratedState, type QueryClient } from '@tanstack/react-query';

const STORAGE_KEY = 'mimedu.queries.v1';
const MAX_AGE_MS = 7 * 24 * 60 * 60_000;
const SAVE_DELAY_MS = 2_000;

/** Yalnız ana səhifənin ümumi siyahıları (şəxsi məlumat yox). */
const PERSISTED = new Set(['stats', 'trainings', 'folders', 'blog']);

const isPersisted = (key: readonly unknown[]) => key.length === 1 && PERSISTED.has(String(key[0]));

/** Son görülən siyahılar dərhal göstərilir; köhnə sayıldığı üçün arxa planda yenilənir. */
export async function restoreQueryCache(client: QueryClient) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as { at: number; state: DehydratedState };
    if (Date.now() - saved.at < MAX_AGE_MS) hydrate(client, saved.state);
  } catch {
    // Keş yalnız sürət üçündür.
  }
}

async function save(client: QueryClient) {
  try {
    const state = dehydrate(client, {
      shouldDehydrateMutation: () => false,
      shouldDehydrateQuery: query => query.state.status === 'success' && isPersisted(query.queryKey),
    });
    if (state.queries.length) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ at: Date.now(), state }));
    else await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Yaddaş dolu ola bilər — növbəti dəfə.
  }
}

/** Siyahılar dəyişəndə telefona yazır. Çıxışda `client.clear()` buranı da boşaldır. */
export function persistQueryCache(client: QueryClient) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsubscribe = client.getQueryCache().subscribe(event => {
    const changed = event.type === 'removed' || (event.type === 'updated' && event.action.type === 'success');
    if (!changed || !isPersisted(event.query.queryKey)) return;
    clearTimeout(timer);
    timer = setTimeout(() => save(client), SAVE_DELAY_MS);
  });
  return () => {
    clearTimeout(timer);
    unsubscribe();
  };
}
