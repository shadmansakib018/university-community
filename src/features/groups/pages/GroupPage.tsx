import { MessagesSquare } from 'lucide-react'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { LoadingState } from '@/components/shared/LoadingState'
import { Button } from '@/components/ui/button'
import { createPost } from '@/features/posts/api'
import { CreatePostForm } from '@/features/posts/components/CreatePostForm'
import { PostCard } from '@/features/posts/components/PostCard'
import { useGroupFeed } from '@/features/posts/hooks'
import type { CreatePostValues } from '@/features/posts/schemas'
import { getErrorMessage } from '@/lib/errors'
import { GroupHeader } from '../components/GroupHeader'
import { GroupNotFound } from '../components/GroupNotFound'
import { JoinPrompt } from '../components/JoinPrompt'
import { MembershipButton } from '../components/MembershipButton'
import { useGroupWithMembership } from '../hooks'

export function GroupPage() {
  const { groupId = '' } = useParams()
  // The key resets local state when navigating between groups.
  return <GroupView key={groupId} groupId={groupId} />
}

function GroupView({ groupId }: { groupId: string }) {
  const { data, error, isLoading, reload, membership } = useGroupWithMembership(groupId)

  if (error) return <ErrorState message={error} onRetry={reload} />
  if (isLoading || !data) return <LoadingState label="Loading community…" />

  const { group, isMember } = data
  if (!group) return <GroupNotFound />

  const universityName = group.university.name
  const join = () => membership.join(group.id, universityName)
  const leave = () => membership.leave(group.id, universityName)
  const isPending = membership.isPending(group.id)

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

      {isMember ? (
        <MemberFeed groupId={group.id} />
      ) : (
        <JoinPrompt universityName={universityName} onJoin={join} isPending={isPending} />
      )}
    </div>
  )
}

/** Mounted only for members, so the feed loads after joining and unloads after leaving. */
function MemberFeed({ groupId }: { groupId: string }) {
  const feed = useGroupFeed(groupId)

  const submitPost = async (values: CreatePostValues) => {
    try {
      feed.addPost(await createPost(groupId, values))
      toast.success('Discussion posted')
    } catch (error) {
      toast.error('Couldn’t post your discussion', { description: getErrorMessage(error) })
      throw error
    }
  }

  const renderPosts = () => {
    if (feed.error) return <ErrorState message={feed.error} onRetry={feed.reload} />
    if (feed.isLoading || !feed.posts) return <LoadingState label="Loading discussions…" />
    if (feed.posts.length === 0) {
      return (
        <EmptyState
          icon={MessagesSquare}
          title="No discussions yet"
          description="Start the first conversation in this community using the form above."
        />
      )
    }
    return (
      <>
        <ul className="space-y-3">
          {feed.posts.map((post) => (
            <li key={post.id}>
              <PostCard post={post} />
            </li>
          ))}
        </ul>
        {feed.hasMore && (
          <div className="flex justify-center">
            <Button variant="outline" size="lg" onClick={feed.loadMore} disabled={feed.isLoadingMore}>
              {feed.isLoadingMore ? 'Loading…' : 'Load more'}
            </Button>
          </div>
        )}
      </>
    )
  }

  return (
    <>
      <CreatePostForm onSubmit={submitPost} />
      <section aria-labelledby="feed-heading" className="space-y-4">
        <h2 id="feed-heading" className="text-sm font-medium text-muted-foreground">
          Latest discussions
        </h2>
        {renderPosts()}
      </section>
    </>
  )
}
