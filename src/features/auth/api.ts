import { toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { SignUpValues } from './schemas'

function appUrl(path: string): string {
  return `${window.location.origin}${path}`
}

/**
 * Creates the account. The profile row is created by the `handle_new_user`
 * database trigger from this metadata. Returns true if a session started
 * immediately (email confirmation disabled), false if an email was sent.
 */
export async function signUp(values: SignUpValues): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      data: { display_name: values.displayName, student_status: values.studentStatus },
      emailRedirectTo: appUrl('/auth/callback'),
    },
  })
  if (error) throw toAppError(error)
  return data.session !== null
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw toAppError(error)
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw toAppError(error)
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: appUrl('/reset-password'),
  })
  if (error) throw toAppError(error)
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw toAppError(error)
}
