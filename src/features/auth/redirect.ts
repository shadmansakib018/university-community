export const DEFAULT_SIGNED_IN_PATH = '/dashboard'

/**
 * Returns `value` only if it is a relative in-app path (e.g. "/groups/1?x=2").
 * Anything else — absolute URLs, protocol-relative "//evil.com", "/\evil.com",
 * javascript: URLs — falls back to the dashboard. Prevents open redirects.
 */
export function sanitizeRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return DEFAULT_SIGNED_IN_PATH
  }

  const base = 'http://app.invalid'
  try {
    const url = new URL(value, base)
    if (url.origin !== base) return DEFAULT_SIGNED_IN_PATH
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return DEFAULT_SIGNED_IN_PATH
  }
}

/** Login URL that returns the user to `path` after signing in. */
export function loginUrlFor(path: string): string {
  return `/login?redirectTo=${encodeURIComponent(path)}`
}
