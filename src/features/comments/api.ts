import { PROFILE_COLUMNS, toPublicProfile } from '@/features/profile/api'
import { AppError, toAppError } from '@/lib/errors'
import { isUuid } from '@/lib/ids'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database.types'
import type { CreateCommentValues } from './schemas'
import type { Comment } from './types'

const COMMENT_COLUMNS = `id, post_id, body, created_at, author:profiles!inner(${PROFILE_COLUMNS})` as const

type CommentRow = Pick<Tables<'comments'>, 'id' | 'post_id' | 'body' | 'created_at'> & {
  author: Pick<Tables<'profiles'>, 'id' | 'display_name' | 'student_status'>
}

function toComment(row: CommentRow): Comment {
  return {
    id: row.id,
    postId: row.post_id,
    author: toPublicProfile(row.author),
    body: row.body,
    createdAt: row.created_at,
  }
}

/** A post's comments, oldest first. RLS returns nothing to non-members. */
export async function getComments(postId: string): Promise<Comment[]> {
  if (!isUuid(postId)) return []
  const { data, error } = await supabase
    .from('comments')
    .select(COMMENT_COLUMNS)
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw toAppError(error)
  return data.map(toComment)
}

/** Comments as the signed-in user: author_id is filled in by the database, never sent. */
export async function createComment(postId: string, values: CreateCommentValues): Promise<Comment> {
  const { data, error } = await supabase
    .from('comments')
    .insert({ post_id: postId, body: values.body })
    .select(COMMENT_COLUMNS)
    .single()
  if (error) throw toAppError(error)
  return toComment(data)
}

/** Deletes the caller's own comment. RLS matches no row for anyone else. */
export async function deleteComment(commentId: string): Promise<void> {
  const { error, count } = await supabase.from('comments').delete({ count: 'exact' }).eq('id', commentId)
  if (error) throw toAppError(error)
  if (count === 0) throw new AppError('This comment was already deleted, or it isn’t yours to delete.')
}
