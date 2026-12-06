import { PROFILE_COLUMNS, toPublicProfile } from '@/features/profile/api'
import { AppError, toAppError } from '@/lib/errors'
import { isUuid } from '@/lib/ids'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database.types'
import type { CreatePostValues } from './schemas'
import type { Post } from './types'

export const FEED_PAGE_SIZE = 20

const POST_COLUMNS =
  `id, group_id, title, body, created_at, author:profiles!inner(${PROFILE_COLUMNS}), comments(count)` as const

type PostRow = Pick<Tables<'posts'>, 'id' | 'group_id' | 'title' | 'body' | 'created_at'> & {
  author: Pick<Tables<'profiles'>, 'id' | 'display_name' | 'student_status'>
  comments: { count: number }[]
}

function toPost(row: PostRow): Post {
  return {
    id: row.id,
    groupId: row.group_id,
    author: toPublicProfile(row.author),
    title: row.title,
    body: row.body,
    createdAt: row.created_at,
    commentCount: row.comments[0]?.count ?? 0,
  }
}

export type FeedPage = {
  posts: Post[]
  hasMore: boolean
}

/**
 * One page of a group's feed, newest first. Pass the last post already shown as `after`
 * to get the next page. Paging by (created_at, id) means new posts never shift or duplicate a page.
 * RLS returns nothing to non-members.
 */
export async function getGroupPosts(groupId: string, after?: Post): Promise<FeedPage> {
  let query = supabase.from('posts').select(POST_COLUMNS).eq('group_id', groupId)
  if (after) {
    const createdAt = `"${after.createdAt}"`
    query = query.or(`created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${after.id})`)
  }
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(FEED_PAGE_SIZE + 1)
  if (error) throw toAppError(error)
  return { posts: data.slice(0, FEED_PAGE_SIZE).map(toPost), hasMore: data.length > FEED_PAGE_SIZE }
}

/** The post with this id, or null if it doesn't exist or the caller isn't a member of its group. */
export async function getPost(postId: string): Promise<Post | null> {
  if (!isUuid(postId)) return null
  const { data, error } = await supabase.from('posts').select(POST_COLUMNS).eq('id', postId).maybeSingle()
  if (error) throw toAppError(error)
  return data ? toPost(data) : null
}

/** Creates a post as the signed-in user: author_id is filled in by the database, never sent. */
export async function createPost(groupId: string, values: CreatePostValues): Promise<Post> {
  const { data, error } = await supabase
    .from('posts')
    .insert({ group_id: groupId, title: values.title, body: values.body })
    .select(POST_COLUMNS)
    .single()
  if (error) throw toAppError(error)
  return toPost(data)
}

/** Deletes the caller's own post (its comments cascade). RLS matches no row for anyone else. */
export async function deletePost(postId: string): Promise<void> {
  const { error, count } = await supabase.from('posts').delete({ count: 'exact' }).eq('id', postId)
  if (error) throw toAppError(error)
  if (count === 0) throw new AppError('This post was already deleted, or it isn’t yours to delete.')
}
