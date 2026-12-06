import { toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database.types'
import type { ProfileValues } from './schemas'
import type { PublicProfile } from './types'

/** Public profile columns; also used to embed post and comment authors. */
export const PROFILE_COLUMNS = 'id, display_name, student_status'

type ProfileRow = Pick<Tables<'profiles'>, 'id' | 'display_name' | 'student_status'>

export function toPublicProfile(row: ProfileRow): PublicProfile {
  return { id: row.id, displayName: row.display_name, studentStatus: row.student_status }
}

/** The profile for `userId`, or null if it doesn't exist. */
export async function getProfile(userId: string): Promise<PublicProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle()
  if (error) throw toAppError(error)
  return data ? toPublicProfile(data) : null
}

/** Updates the caller's own profile. RLS rejects any other row. */
export async function updateProfile(userId: string, values: ProfileValues): Promise<PublicProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: values.displayName, student_status: values.studentStatus })
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single()
  if (error) throw toAppError(error)
  return toPublicProfile(data)
}
