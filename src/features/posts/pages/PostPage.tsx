import { ArrowLeft } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { AuthorMeta } from '@/components/shared/AuthorMeta'
import { DeleteButton } from '@/components/shared/DeleteButton'
import { ErrorState } from '@/components/shared/ErrorState'
import { LoadingState } from '@/components/shared/LoadingState'
import { Card, CardContent } from '@/components/ui/card'
import { useCurrentUser } from '@/features/auth/useAuth'
import { createComment, deleteComment, getComments } from '@/features/comments/api'
import { CommentForm } from '@/features/comments/components/CommentForm'
import { CommentList } from '@/features/comments/components/CommentList'
import type { CreateCommentValues } from '@/features/comments/schemas'
import { GroupNotFound } from '@/features/groups/components/GroupNotFound'
import { JoinPrompt } from '@/features/groups/components/JoinPrompt'
import { useGroupWithMembership } from '@/features/groups/hooks'
import type { Group } from '@/features/groups/types'
import { getErrorMessage } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'
import { deletePost, getPost } from '../api'

export function PostPage() {
  const { groupId = '', postId = '' } = useParams()
  return <PostView key={`${groupId}/${postId}`} groupId={groupId} postId={postId} />
}

function PostView({ groupId, postId }: { groupId: string; postId: string }) {
  const { data, error, isLoading, reload, membership } = useGroupWithMembership(groupId)

  if (error) return <ErrorState message={error} onRetry={reload} />
  if (isLoading || !data) return <LoadingState label="Loading discussion…" />

  const { group, isMember } = data
  if (!group) return <GroupNotFound />

  const backLink = (
    <Link
      to={`/groups/${group.id}`}
      className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {group.university.name}
    </Link>
  )

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {backLink}
      {isMember ? (
        <PostThread group={group} postId={postId} />
      ) : (
        <JoinPrompt
          universityName={group.university.name}
          onJoin={() => membership.join(group.id, group.university.name)}
          isPending={membership.isPending(group.id)}
        />
      )}
    </div>
  )
}

/** Mounted only for members: RLS hides posts and comments from everyone else. */
function PostThread({ group, postId }: { group: Group; postId: string }) {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const { data, error, isLoading, reload, setData } = useAsyncData(
    useCallback(async () => {
      const [post, comments] = await Promise.all([getPost(postId), getComments(postId)])
      return { post, comments }
    }, [postId]),
  )
  const [isDeletingPost, setIsDeletingPost] = useState(false)
  const [deletingCommentIds, setDeletingCommentIds] = useState<ReadonlySet<string>>(() => new Set())

  if (error) return <ErrorState message={error} onRetry={reload} />
  if (isLoading || !data) return <LoadingState label="Loading discussion…" />

  const { post, comments } = data
  if (!post || post.groupId !== group.id) return <GroupNotFound title="Discussion not found" />

  const removePost = async () => {
    setIsDeletingPost(true)
    try {
      await deletePost(post.id)
      toast.success('Post deleted')
      navigate(`/groups/${group.id}`)
    } catch (error) {
      toast.error('Couldn’t delete this post', { description: getErrorMessage(error) })
      setIsDeletingPost(false)
    }
  }

  const addComment = async (values: CreateCommentValues) => {
    try {
      const comment = await createComment(post.id, values)
      setData((current) => ({ ...current, comments: [...current.comments, comment] }))
      toast.success('Comment added')
    } catch (error) {
      toast.error('Couldn’t add your comment', { description: getErrorMessage(error) })
      throw error
    }
  }

  const setCommentDeleting = (commentId: string, isDeleting: boolean) =>
    setDeletingCommentIds((current) => {
      const next = new Set(current)
      if (isDeleting) next.add(commentId)
      else next.delete(commentId)
      return next
    })

  const removeComment = async (commentId: string) => {
    setCommentDeleting(commentId, true)
    try {
      await deleteComment(commentId)
      setData((current) => ({ ...current, comments: current.comments.filter((comment) => comment.id !== commentId) }))
      toast.success('Comment deleted')
    } catch (error) {
      toast.error('Couldn’t delete this comment', { description: getErrorMessage(error) })
    } finally {
      setCommentDeleting(commentId, false)
    }
  }

  return (
    <>
      <Card>
        <CardContent className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <AuthorMeta author={post.author} createdAt={post.createdAt} />
            {post.author.id === user.id && (
              <DeleteButton
                itemLabel="post"
                description="This post and all of its comments, including other students’ comments, will be permanently removed."
                onConfirm={removePost}
                isPending={isDeletingPost}
              />
            )}
          </div>
          <h1 className="text-2xl font-semibold break-words">{post.title}</h1>
          <p className="leading-relaxed break-words whitespace-pre-line">{post.body}</p>
        </CardContent>
      </Card>

      <section aria-labelledby="comments-heading" className="space-y-4">
        <h2 id="comments-heading" className="text-lg font-semibold">
          Comments ({comments.length})
        </h2>
        <CommentList
          comments={comments}
          currentUserId={user.id}
          onDelete={removeComment}
          deletingIds={deletingCommentIds}
        />
        <Card>
          <CardContent>
            <CommentForm onSubmit={addComment} />
          </CardContent>
        </Card>
      </section>
    </>
  )
}
