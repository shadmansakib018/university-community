import { AppError, toAppError } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Group } from './types'

const GROUP_COLUMNS = 'id, university:universities!inner(id, name, city, state)'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The group with this id, or null if it doesn't exist. */
export async function getGroup(groupId: string): Promise<Group | null> {
  if (!UUID_PATTERN.test(groupId)) return null
  const { data, error } = await supabase.from('groups').select(GROUP_COLUMNS).eq('id', groupId).maybeSingle()
  if (error) throw toAppError(error)
  return data
}

/** Groups the user has joined, most recently joined first. */
export async function getMyGroups(userId: string): Promise<Group[]> {
  const { data, error } = await supabase
    .from('group_members')
    .select(`group:groups!inner(${GROUP_COLUMNS})`)
    .eq('user_id', userId)
    .order('joined_at', { ascending: false })
  if (error) throw toAppError(error)
  return data.map((row) => row.group)
}

/** Ids of every group the user has joined. */
export async function getMyGroupIds(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase.from('group_members').select('group_id').eq('user_id', userId)
  if (error) throw toAppError(error)
  return new Set(data.map((row) => row.group_id))
}

export async function isGroupMember(groupId: string, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw toAppError(error)
  return data !== null
}

/** Joins as the signed-in user: user_id is filled in by the database, never sent. */
export async function joinGroup(groupId: string): Promise<void> {
  const { error } = await supabase.from('group_members').insert({ group_id: groupId })
  // Already a member (e.g. joined in another tab): the outcome the user wanted.
  if (error && error.code !== '23505') throw toAppError(error)
}

export async function leaveGroup(groupId: string, userId: string): Promise<void> {
  const { error, count } = await supabase
    .from('group_members')
    .delete({ count: 'exact' })
    .eq('group_id', groupId)
    .eq('user_id', userId)
  if (error) throw toAppError(error)
  if (count === 0) throw new AppError('You aren’t a member of this community.')
}
