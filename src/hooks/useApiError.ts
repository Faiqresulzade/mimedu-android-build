import { ApiError } from '../api';

/** Backend xətasını istifadəçiyə göstəriləcək mətnə çevirir. */
export function apiErrorMessage(error: unknown, fallback = 'Xəta baş verdi.'): string {
  if (error instanceof ApiError) return error.detail || error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/**
 * Validasiya xətalarını form sahələrinə paylamaq üçün: backend `errors` açarları
 * PascalCase (`Password`) gəlir, form sahələri camelCase (`password`).
 */
export function apiFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.errors) return {};
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.errors)) {
    if (!messages.length) continue;
    const field = key.charAt(0).toLowerCase() + key.slice(1);
    result[field] = messages.join(' ');
  }
  return result;
}
