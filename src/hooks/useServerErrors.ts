import { useCallback, useState } from 'react';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { apiErrorMessage, apiFieldErrors } from './useApiError';

/**
 * Backend `{ statusCode, message, errors? }` xətasını formaya paylayır:
 * tanınan sahələrin xətası sahənin altına, qalanı ümumi `ErrorNote`-a.
 */
export function useServerErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
) {
  const [formError, setFormError] = useState<string | null>(null);

  const handle = useCallback(
    (error: unknown, fallback: string) => {
      const fieldErrors = apiFieldErrors(error);
      const unmatched: string[] = [];

      for (const [key, message] of Object.entries(fieldErrors)) {
        if ((fields as readonly string[]).includes(key)) {
          setError(key as Path<T>, { type: 'server', message });
        } else {
          unmatched.push(message);
        }
      }

      const hasFieldErrors = Object.keys(fieldErrors).length > unmatched.length;
      if (unmatched.length) setFormError(unmatched.join(' '));
      else if (!hasFieldErrors) setFormError(apiErrorMessage(error, fallback));
      else setFormError(null);
    },
    [fields, setError],
  );

  return { formError, setFormError, handleServerError: handle };
}
