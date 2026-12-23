import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import Config from 'react-native-config';
import * as Keychain from 'react-native-keychain';
import { useServerStatus } from '../store/serverStatus';

export const API_ORIGIN = Config.API_ORIGIN ?? 'https://mimeduazback.onrender.com';
export const API_BASE = `${API_ORIGIN}/api/v1`;

/** Render free plan soyuq başlanğıcda 30–60 s cavab vermir — ona görə uzun timeout. */
export const REQUEST_TIMEOUT_MS = 70_000;
/** Bu müddətdən uzun çəkən sorğuda "Server oyanır..." göstərilir. */
const SLOW_REQUEST_MS = 4_000;

const KEYCHAIN_SERVICE = 'az.mimedu.app.refreshToken';

/** Mobil fayl yükləmə obyekti — brauzerdəki `File`-ın RN qarşılığı. */
export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

/**
 * Access token yalnız yaddaşda (modul dəyişəni) saxlanılır.
 * Refresh token Keychain/Keystore-dadır; sinxron oxumaq üçün yaddaşda da kopyası var —
 * tətbiq açılanda `loadRefreshToken()` onu Keychain-dən yükləyir.
 */
let accessToken: string | null = null;
let refreshToken: string | null = null;
/** Keychain yazıları ardıcıl getsin — rotasiyada köhnə token yenisinin üstünə yazılmasın. */
let keychainQueue: Promise<unknown> = Promise.resolve();

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getRefreshToken() {
  return refreshToken;
}

export function setRefreshToken(token: string | null) {
  refreshToken = token;
  keychainQueue = keychainQueue
    .then(async () => {
      if (token) {
        await Keychain.setGenericPassword('refreshToken', token, { service: KEYCHAIN_SERVICE });
      } else {
        await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
      }
    })
    .catch(() => {
      // Keychain əlçatan deyilsə sessiya yalnız bu açılış üçün qalır.
    });
}

/** Tətbiq açılanda bir dəfə çağırılır. */
export async function loadRefreshToken(): Promise<string | null> {
  try {
    const credentials = await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE });
    refreshToken = credentials ? credentials.password : null;
  } catch {
    refreshToken = null;
  }
  return refreshToken;
}

export function setTokens(access: string | null, refresh: string | null) {
  setAccessToken(access);
  setRefreshToken(refresh);
}

export function clearTokens() {
  setTokens(null, null);
}

/** Statik fayl linkləri /api/v1 prefiksi olmadan, birbaşa origin-dən verilir. */
export function fileUrl(relativePath: string) {
  return `${API_ORIGIN}${relativePath}`;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }

  /** Validasiya xətalarının hamısını bir sətirdə birləşdirir. */
  get detail(): string {
    if (!this.errors) return this.message;
    const flat = Object.values(this.errors).flat();
    return flat.length ? flat.join(' ') : this.message;
  }
}

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
});

/* ---------- "Server oyanır" göstəricisi ---------- */

type TimedConfig = InternalAxiosRequestConfig & {
  _retried?: boolean;
  _slowTimer?: ReturnType<typeof setTimeout>;
};

function startSlowTimer(config: TimedConfig) {
  config._slowTimer = setTimeout(() => {
    config._slowTimer = undefined;
    useServerStatus.getState().slowStarted();
  }, SLOW_REQUEST_MS);
}

function stopSlowTimer(config: TimedConfig | undefined) {
  if (!config) return;
  if (config._slowTimer) {
    clearTimeout(config._slowTimer);
    config._slowTimer = undefined;
  } else {
    useServerStatus.getState().slowFinished();
  }
}

/** Login/qeydiyyat/refresh-in 401-i "yanlış məlumat"dır, sessiyanın bitməsi deyil. */
const CREDENTIAL_CALL = /\/auth\/(login|register|refresh)/;

api.interceptors.request.use(async (config: TimedConfig) => {
  startSlowTimer(config);
  // Tətbiq təzə açılıb: 401 alıb təkrarlamaqdansa əvvəlcə bir dəfə token alınır.
  if (!accessToken && refreshToken && !CREDENTIAL_CALL.test(config.url ?? '')) {
    await refreshOnce();
  }
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  // FormData göndəriləndə Content-Type-ı XHR özü (boundary ilə) qoymalıdır.
  if (config.data instanceof FormData) {
    config.headers.delete('Content-Type');
  }
  return config;
});

/** Session bitəndə AuthContext-in xəbər tutması üçün callback. */
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

/** Paralel 401-lərin hamısı eyni refresh sorğusunu gözləsin. */
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  try {
    // Interceptor-a düşməmək üçün təmiz axios istifadə olunur.
    const { data } = await axios.post(
      `${API_BASE}/auth/refresh`,
      { refreshToken: refresh },
      { timeout: REQUEST_TIMEOUT_MS },
    );
    // Gözləyərkən istifadəçi çıxıb və ya başqa hesabla girib — köhnə cavab onu əvəz etməsin.
    if (getRefreshToken() !== refresh) return accessToken;
    setTokens(data.accessToken, data.refreshToken);
    return data.accessToken as string;
  } catch (error) {
    // Yalnız server token-i rədd edəndə sessiyanı silirik; şəbəkə xətasında token qalır.
    if (
      error instanceof AxiosError &&
      error.response?.status === 401 &&
      getRefreshToken() === refresh
    ) {
      clearTokens();
      onSessionExpired?.();
    }
    return null;
  }
}

function refreshOnce(): Promise<string | null> {
  refreshPromise ??= refreshAccessToken().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

function networkMessage(error: AxiosError): string {
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'Server cavab vermədi. Bir az sonra yenidən cəhd edin.';
  }
  return 'İnternet bağlantısı yoxdur və ya server əlçatan deyil.';
}

api.interceptors.response.use(
  (response) => {
    stopSlowTimer(response.config as TimedConfig);
    return response;
  },
  async (error: AxiosError<{ message?: string; errors?: Record<string, string[]> }>) => {
    const config = error.config as TimedConfig | undefined;
    stopSlowTimer(config);
    const status = error.response?.status;

    const isCredentialCall = CREDENTIAL_CALL.test(config?.url ?? '');

    if (status === 401 && config && !isCredentialCall) {
      if (!config._retried && getRefreshToken()) {
        config._retried = true;

        const newToken = await refreshOnce();

        if (newToken) {
          config.headers.set('Authorization', `Bearer ${newToken}`);
          return api.request(config);
        }
      } else if (!getRefreshToken() && config.headers.has('Authorization')) {
        // Token-lə göndərilmiş sorğu, amma bərpa üçün refresh token yoxdur.
        onSessionExpired?.();
      }
    }

    if (!error.response) {
      throw new ApiError(0, networkMessage(error));
    }

    const body = error.response.data;
    throw new ApiError(
      status ?? 0,
      body?.message ?? error.message ?? 'Xəta baş verdi',
      body?.errors,
    );
  },
);
