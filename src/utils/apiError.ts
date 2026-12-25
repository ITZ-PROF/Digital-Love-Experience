import axios from 'axios';

/** Returns the backend's error message when there is one, otherwise the given fallback. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  return fallback;
}

export function getApiErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError<{ code?: string }>(error)) {
    return error.response?.data?.code;
  }
  return undefined;
}

/** Checkout refused because that experience has already been paid for. */
export function isAlreadyPaidError(error: unknown): boolean {
  return getApiErrorCode(error) === 'EXPERIENCE_ALREADY_PAID';
}

export function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}
