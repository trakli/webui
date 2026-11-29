export type SignInProblem = 'invalid' | 'rate-limited' | 'network' | 'unavailable' | 'other';

export const CODE_LENGTH = 6;

export const isValidEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value.trim());

export const normalizeCode = (value: string) => value.replace(/\D/g, '').slice(0, CODE_LENGTH);

export const isCompleteCode = (value: string) => normalizeCode(value).length === CODE_LENGTH;

export const needsSecondStep = (data: unknown) =>
  !!data &&
  typeof data === 'object' &&
  (data as { two_factor_required?: boolean }).two_factor_required === true;

export function signInProblem(error: unknown): SignInProblem {
  const err = error as {
    statusCode?: number;
    status?: number;
    response?: { status?: number };
  } | null;
  const status = err?.statusCode ?? err?.status ?? err?.response?.status;
  if (!status) return 'network';
  if (status === 422 || status === 401) return 'invalid';
  if (status === 429) return 'rate-limited';
  if (status === 404) return 'unavailable';
  return 'other';
}
