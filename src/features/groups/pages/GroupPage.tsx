import { MessagesSquare } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { LoadingState } from '@/components/shared/LoadingState'
import { useCurrentUser } from '@/features/auth/useAuth'
import { CreatePostForm } from '@/features/posts/components/CreatePostForm'
import { PostCard } from '@/features/posts/components/PostCard'
import type { CreatePostValues } from '@/features/posts/schemas'
import type { Post } from '@/features/posts/types'
import { useAsyncData } from '@/lib/useAsyncData'
import { getPostsForGroup } from '@/mocks/queries'
import { getGroup, isGroupMember } from '../api'
import { GroupHeader } from '../components/GroupHeader'
import { GroupNotFound } from '../components/GroupNotFound'
import { JoinPrompt } from '../components/JoinPrompt'
import { MembershipButton } from '../components/MembershipButton'
import { useMembershipActions } from '../hooks'

export function GroupPage() {
  const { groupId = '' } = useParams()
  // The key resets local state when navigating between groups.
  return <GroupFeed key={groupId} groupId={groupId} />
}

function GroupFeed({ groupId }: { groupId: string }) {
  const user = useCurrentUser()
  const { data, error, isLoading, reload, setData } = useAsyncData(
    useCallback(async () => {
      const [group, isMember] = await Promise.all([getGroup(groupId), isGroupMember(groupId, user.id)])
      return { group, isMember }
    }, [groupId, user.id]),
  )
  const membership = useMembershipActions((_, isMember) => setData((current) => ({ ...current, isMember })))
  // TODO(M4): replace the preview posts and mock feed with Supabase-backed posts.
  const [previewPosts, setPreviewPosts] = useState<Post[]>([])

  if (error) return <ErrorState message={error} onRetry={reload} />
  if (isLoading || !data) return <LoadingState label="Loading community…" />

  const { group, isMember } = data
  if (!group) return <GroupNotFound />

  const universityName = group.university.name
  const join = () => membership.join(group.id, universityName)
  const leave = () => membership.leave(group.id, universityName)
  const isPending = membership.isPending(group.id)

  const posts = [...previewPosts, ...getPostsForGroup(groupId)]
  const previewPostIds = new Set(previewPosts.map((post) => post.id))

  const createPost = (values: CreatePostValues) => {
    const post: Post = {
      id: `preview-${crypto.randomUUID()}`,
      groupId,
      author: { id: user.id, displayName: user.displayName, studentStatus: user.studentStatus },
      title: values.title,
      body: values.body,
      createdAt: new Date().toISOString(),
      commentCount: 0,
    }
    setPreviewPosts((current) => [post, ...current])
    toast.success('Post added to this preview', { description: 'Posts are saved starting in the next update.' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <GroupHeader
        group={group}
        actions={
          <MembershipButton
            isMember={isMember}
            universityName={universityName}
            onJoin={join}
            onLeave={leave}
            isPending={isPending}
          />
        }
      />

      {!isMember ? (
        <JoinPrompt universityName={universityName} onJoin={join} isPending={isPending} />
      ) : (
        <>
          <CreatePostForm onSubmit={createPost} />

          <section aria-labelledby="feed-heading" className="space-y-4">
            <h2 id="feed-heading" className="text-sm font-medium text-muted-foreground">
              Latest discussions
            </h2>
            {posts.length === 0 ? (
              <EmptyState
                icon={MessagesSquare}
                title="No discussions yet"
                description="Start the first conversation in this community using the form above."
              />
            ) : (
              <ul className="space-y-3">
                {posts.map((post) => (
                  <li key={post.id}>
                    <PostCard post={post} linkable={!previewPostIds.has(post.id)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
