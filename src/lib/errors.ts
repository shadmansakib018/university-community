import { isAuthError } from '@supabase/supabase-js'

/** Normalized error thrown by every api.ts function. `message` is safe to show users. */
export class AppError extends Error {
  readonly code: string | undefined

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'AppError'
    this.code = code
  }
}

const GENERIC_MESSAGE = 'Something went wrong. Please try again.'

/** Supabase Auth error codes → user-facing text. */
const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Incorrect email or password.',
  email_not_confirmed: 'Confirm your email first. Check your inbox for the link we sent.',
  over_email_send_rate_limit: 'Too many emails sent. Wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes and try again.',
  weak_password: 'Choose a stronger password.',
  same_password: 'Your new password must be different from your current one.',
  session_not_found: 'Your session has expired. Log in again.',
  signup_disabled: 'Sign-ups are currently closed.',
  email_address_invalid: 'Enter a valid email address.',
}

/** Postgres / PostgREST error codes → user-facing text. */
const DB_MESSAGES: Record<string, string> = {
  '23505': 'That already exists.',
  '23514': 'Some values aren’t allowed. Check the form and try again.',
  '42501': 'You don’t have permission to do that.',
  PGRST116: 'We couldn’t find that.',
}

function hasStringCode(error: unknown): error is { code: string } {
  return typeof error === 'object' && error !== null && typeof (error as { code?: unknown }).code === 'string'
}

/** Converts any thrown value (Auth, PostgREST, network) into an AppError. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error

  if (isAuthError(error)) {
    const code = error.code ?? undefined
    if (code && AUTH_MESSAGES[code]) return new AppError(AUTH_MESSAGES[code], code)
    if (error.status === 429) return new AppError(AUTH_MESSAGES.over_request_rate_limit, code)
    return new AppError(GENERIC_MESSAGE, code)
  }

  if (hasStringCode(error)) {
    return new AppError(DB_MESSAGES[error.code] ?? GENERIC_MESSAGE, error.code)
  }

  if (error instanceof TypeError) {
    return new AppError('Can’t reach the server. Check your connection and try again.', 'network')
  }

  return new AppError(GENERIC_MESSAGE)
}

/** Message to show for any caught error. */
export function getErrorMessage(error: unknown): string {
  return toAppError(error).message
}
