import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'
import { getGroupPosts } from './api'
import type { Post } from './types'

/** A group's feed: first page on mount, then "Load more" appends older posts. */
export function useGroupFeed(groupId: string) {
  const feed = useAsyncData(useCallback(() => getGroupPosts(groupId), [groupId]))
  const { data, setData } = feed
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const loadMore = async () => {
    const last = data?.posts.at(-1)
    if (!last || isLoadingMore) return
    setIsLoadingMore(true)
    try {
      const page = await getGroupPosts(groupId, last)
      setData((current) => {
        const shown = new Set(current.posts.map((post) => post.id))
        return { posts: [...current.posts, ...page.posts.filter((post) => !shown.has(post.id))], hasMore: page.hasMore }
      })
    } catch (error) {
      toast.error('Couldn’t load more discussions', { description: getErrorMessage(error) })
    } finally {
      setIsLoadingMore(false)
    }
  }

  const addPost = (post: Post) => setData((current) => ({ ...current, posts: [post, ...current.posts] }))

  return {
    posts: data?.posts,
    hasMore: data?.hasMore ?? false,
    error: feed.error,
    isLoading: feed.isLoading,
    reload: feed.reload,
    isLoadingMore,
    loadMore,
    addPost,
  }
}
