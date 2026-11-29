import type { Group } from '@/features/groups/types'
import { toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'

export const SEARCH_RESULT_LIMIT = 25

/** Escapes LIKE wildcards so "%" and "_" match literally. PostgREST also treats "*" as a wildcard, so drop it. */
export function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, (char) => `\\${char}`).replace(/\*/g, '')
}

/** Universities whose name contains `term` (case-insensitive), with their group id. */
export async function searchUniversities(term: string): Promise<Group[]> {
  const pattern = escapeLikePattern(term)
  if (!pattern) return []

  const { data, error } = await supabase
    .from('universities')
    .select('id, name, city, state, group:groups!inner(id)')
    .ilike('name', `%${pattern}%`)
    .order('name')
    .limit(SEARCH_RESULT_LIMIT)
  if (error) throw toAppError(error)

  return data.map((row) => ({
    id: row.group.id,
    university: { id: row.id, name: row.name, city: row.city, state: row.state },
  }))
}
