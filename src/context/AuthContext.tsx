import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ApiError,
  authApi,
  clearTokens,
  getRefreshToken,
  loadRefreshToken,
  setSessionExpiredHandler,
  setTokens,
} from '../api';
import { restoreQueryCache } from '../lib/queryCache';
import { queryClient } from '../lib/queryClient';
import type { BecomeAuthorRequest, ChangePasswordRequest, LoginRequest, RegisterRequest, User } from '../types';

/** Son tanınan profil — tətbiq offline açılanda sessiya itməsin deyə. */
const CACHED_USER_KEY = 'mimedu.user';

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  /** Resurs yükləmə icazəsi — backend-in `canPublishResources` sahəsindən. */
  canPublishResources: boolean;
  /** Məktəb şagirdi hesabı — yalnız sınaqlar və şagirdlərə açıq linklər. */
  isPupil: boolean;
  /** Tətbiq açılanda sessiya bərpa olunur — bu müddətdə splash göstərilir. */
  loading: boolean;
  login: (payload: LoginRequest) => Promise<User>;
  register: (payload: RegisterRequest) => Promise<User>;
  becomeAuthor: (payload?: BecomeAuthorRequest) => Promise<User>;
  logout: () => Promise<void>;
  /** Hesabı serverdə silir və lokal sessiyanı bağlayır. Xəta olarsa atır (sessiya qalır). */
  deleteAccount: () => Promise<void>;
  updatePhone: (phone: string) => Promise<void>;
  /** Digər cihazlardakı sessiyalar bağlanır, bu cihazda giriş qalır. */
  changePassword: (payload: ChangePasswordRequest) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

async function cacheUser(user: User | null) {
  try {
    if (user) await AsyncStorage.setItem(CACHED_USER_KEY, JSON.stringify(user));
    else await AsyncStorage.removeItem(CACHED_USER_KEY);
  } catch {
    // Keş yalnız offline rahatlıq üçündür.
  }
}

async function readCachedUser(): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHED_USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

interface AuthProviderProps {
  children: ReactNode;
  /** Sessiya server tərəfindən bitəndə (refresh rədd edildi) — login-ə yönləndirmə üçün. */
  onSessionExpired?: () => void;
}

export function AuthProvider({ children, onSessionExpired }: AuthProviderProps) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const setUser = useCallback((next: User | null) => {
    setUserState(next);
    cacheUser(next);
  }, []);

  /** Açılış yoxlaması getdikcə `true` — bu vaxt token rədd edilsə login ekranına atılmır. */
  const restoring = useRef(true);
  /** Giriş/çıxış olduqda artır ki, gecikmiş açılış cavabı yeni vəziyyəti əvəz etməsin. */
  const session = useRef(0);

  // Tətbiq açılanda Keychain-dəki refresh token ilə sessiyanı bərpa et. Server yatmış ola bilər (30–60 s),
  // ona görə tanınan istifadəçi dərhal içəri buraxılır, profil arxa planda yenilənir.
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      const [refreshToken, cached] = await Promise.all([
        loadRefreshToken(),
        readCachedUser(),
        restoreQueryCache(queryClient),
      ]);
      if (cancelled) return;
      if (!refreshToken) {
        restoring.current = false;
        cacheUser(null);
        setLoading(false);
        return;
      }
      if (cached) {
        setUserState(cached);
        setLoading(false);
      }

      const started = session.current;
      const current = () => !cancelled && session.current === started;
      try {
        // İlk sorğu 401 alacaq (access token yoxdur) və interceptor refresh edəcək.
        const me = await authApi.me();
        if (current()) setUser(me);
      } catch (error) {
        // Yalnız server hesabı rədd edəndə çıxış edilir; şəbəkə/server xətasında sessiya qalır.
        const rejected = error instanceof ApiError && (error.status === 401 || error.status === 403);
        if (rejected && current()) {
          clearTokens();
          setUser(null);
        }
      } finally {
        restoring.current = false;
        if (!cancelled) setLoading(false);
      }
    }

    restore();
    return () => {
      cancelled = true;
    };
  }, [setUser]);

  // Bərpa zamanı token etibarsız çıxsa, istifadəçini login-ə atmırıq — sadəcə qonaq kimi açılır.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearTokens();
      setUser(null);
      queryClient.clear();
      if (!restoring.current) onSessionExpired?.();
    });
    return () => setSessionExpiredHandler(null);
  }, [onSessionExpired, setUser]);

  const login = useCallback(
    async (payload: LoginRequest) => {
      const auth = await authApi.login(payload);
      session.current += 1;
      setTokens(auth.accessToken, auth.refreshToken);
      setUser(auth.user);
      // Qonaq kimi keşlənmiş məlumatlar (isPurchased, canAccess) yenilənsin.
      queryClient.invalidateQueries();
      return auth.user;
    },
    [setUser],
  );

  const register = useCallback(
    async (payload: RegisterRequest) => {
      const auth = await authApi.register(payload);
      session.current += 1;
      setTokens(auth.accessToken, auth.refreshToken);
      setUser(auth.user);
      queryClient.invalidateQueries();
      return auth.user;
    },
    [setUser],
  );

  /**
   * Şagirddən müəllifə keçid. Yeni rol köhnə access token-də olmadığı üçün
   * dərhal refresh edilir — əks halda `POST /resources` hələ də 403 qaytarır.
   */
  const becomeAuthor = useCallback(
    async (payload: BecomeAuthorRequest = {}) => {
      await authApi.becomeAuthor(payload);

      const refreshToken = getRefreshToken();
      if (!refreshToken) throw new Error('Sessiya tapılmadı. Yenidən daxil olun.');

      const auth = await authApi.refresh(refreshToken);
      setTokens(auth.accessToken, auth.refreshToken);
      setUser(auth.user);
      return auth.user;
    },
    [setUser],
  );

  const logout = useCallback(async () => {
    session.current += 1;
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken);
      } catch {
        // Server tərəfdə ləğv alınmasa da lokal sessiyanı bağlayırıq.
      }
    }
    clearTokens();
    setUser(null);
    queryClient.clear();
  }, [setUser]);

  const deleteAccount = useCallback(async () => {
    await authApi.deleteAccount();
    session.current += 1;
    clearTokens();
    setUser(null);
    queryClient.clear();
  }, [setUser]);

  const updatePhone = useCallback(
    async (phone: string) => {
      setUser(await authApi.updatePhone(phone));
    },
    [setUser],
  );

  const changePassword = useCallback(
    async (payload: ChangePasswordRequest) => {
      const auth = await authApi.changePassword(payload);
      setTokens(auth.accessToken, auth.refreshToken);
      setUser(auth.user);
    },
    [setUser],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.roles?.includes('Admin') ?? false,
      isTeacher: user?.roles?.includes('Teacher') ?? false,
      canPublishResources: user?.canPublishResources ?? false,
      isPupil: user?.isPupil ?? false,
      loading,
      login,
      register,
      becomeAuthor,
      logout,
      deleteAccount,
      updatePhone,
      changePassword,
    }),
    [user, loading, login, register, becomeAuthor, logout, deleteAccount, updatePhone, changePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
