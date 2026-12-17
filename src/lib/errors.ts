import { isAuthError, isAuthRetryableFetchError } from '@supabase/supabase-js';

const NETWORK_MESSAGE = "Can't reach the server. Check your connection and try again.";
const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Wrong email or password.',
  email_exists: 'An account with this email already exists. Sign in instead.',
  user_already_exists: 'An account with this email already exists. Sign in instead.',
  email_address_invalid: 'Enter a valid email address.',
  email_not_confirmed: 'Confirm your email first, then sign in.',
  weak_password: 'Choose a stronger password.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  over_email_send_rate_limit: 'Too many attempts. Wait a minute and try again.',
};

/** The request never got an answer: offline, unreachable or timed out. */
export class NetworkError extends Error {}

/** The row does not exist, or belongs to someone else. */
export class NotFoundError extends Error {}

/** Turns any thrown value into text that is safe and useful to show a user. */
export function toUserMessage(error: unknown): string {
  if (error instanceof NetworkError || isAuthRetryableFetchError(error)) return NETWORK_MESSAGE;
  if (error instanceof NotFoundError) return 'This task no longer exists.';
  if (isAuthError(error)) return AUTH_MESSAGES[error.code ?? ''] ?? FALLBACK_MESSAGE;
  return FALLBACK_MESSAGE;
}
