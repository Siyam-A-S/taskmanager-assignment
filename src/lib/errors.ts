import { isAuthError, isAuthRetryableFetchError } from '@supabase/supabase-js';

import type { ExtractionErrorCode } from '../../supabase/functions/_shared/extraction';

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

type ExtractionFailure = ExtractionErrorCode | 'unauthorized';

const EXTRACTION_MESSAGES: Record<ExtractionFailure, string> = {
  invalid_input: 'This text could not be processed. Shorten or rephrase it and try again.',
  unauthorized: 'Your session has expired. Sign out, then sign in again.',
  ai_refused: 'The AI declined to process this text. Rephrase it and try again.',
  invalid_ai_response: 'The AI returned an answer we could not use. Please try again.',
  ai_unavailable: 'The AI service is unavailable right now. Please try again in a moment.',
  ai_timeout: 'The AI took too long to answer. Please try again.',
  internal_error: FALLBACK_MESSAGE,
};

/** The server answered, but the extraction failed. */
export class ExtractionFailedError extends Error {
  code: ExtractionFailure;

  constructor(code: ExtractionFailure) {
    super(code);
    this.code = code;
  }
}

/** The request never got an answer: offline, unreachable or timed out. */
export class NetworkError extends Error {}

/** The row does not exist, or belongs to someone else. */
export class NotFoundError extends Error {}

/** Turns any thrown value into text that is safe and useful to show a user. */
export function toUserMessage(error: unknown): string {
  if (error instanceof NetworkError || isAuthRetryableFetchError(error)) return NETWORK_MESSAGE;
  if (error instanceof ExtractionFailedError) return EXTRACTION_MESSAGES[error.code];
  if (error instanceof NotFoundError) return 'This task no longer exists.';
  if (isAuthError(error)) return AUTH_MESSAGES[error.code ?? ''] ?? FALLBACK_MESSAGE;
  return FALLBACK_MESSAGE;
}
