import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { mockCurrentUser } from '@/test/fixtures'
import { renderRoute } from '@/test/render'

// Serve groups, posts and comments from the fixtures instead of Supabase.
vi.mock('@/features/groups/api', async () => {
  const { mockGroups, mockJoinedGroupIds } = await import('@/test/fixtures')
  return {
    getGroup: async (groupId: string) => mockGroups.find((group) => group.id === groupId) ?? null,
    getMyGroups: async () => mockGroups.filter((group) => mockJoinedGroupIds.includes(group.id)),
    getMyGroupIds: async () => new Set(mockJoinedGroupIds),
    isGroupMember: async (groupId: string) => mockJoinedGroupIds.includes(groupId),
    joinGroup: async () => {},
    leaveGroup: async () => {},
  }
})

vi.mock('@/features/posts/api', async () => {
  const { mockPosts } = await import('@/test/fixtures')
  return {
    getGroupPosts: async (groupId: string) => ({
      posts: mockPosts.filter((post) => post.groupId === groupId),
      hasMore: false,
    }),
    getPost: async (postId: string) => mockPosts.find((post) => post.id === postId) ?? null,
    createPost: async () => {
      throw new Error('not used')
    },
    deletePost: async () => {},
  }
})

vi.mock('@/features/comments/api', async () => {
  const { mockComments } = await import('@/test/fixtures')
  return {
    getComments: async (postId: string) => mockComments.filter((comment) => comment.postId === postId),
    createComment: async () => {
      throw new Error('not used')
    },
    deleteComment: async () => {},
  }
})

const signedIn = { user: mockCurrentUser }

describe('app routes', () => {
  it.each([
    ['/', /meet your university community/i],
    ['/signup', 'Create your account'],
    ['/login', 'Welcome back'],
    ['/forgot-password', 'Reset your password'],
    ['/no-such-page', 'Page not found'],
  ])('renders %s when signed out', async (path, heading) => {
    renderRoute(path)
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  })

  it.each([
    ['/reset-password', 'Choose a new password'],
    ['/auth/callback', 'Email confirmed'],
    ['/dashboard', /welcome back, alex/i],
    ['/discover', 'Discover universities'],
    ['/groups/group-1', 'University of Michigan-Ann Arbor'],
    ['/groups/group-1/posts/post-1', 'Ask me anything about North Campus housing'],
    ['/settings', 'Profile & settings'],
  ])('renders %s when signed in', async (path, heading) => {
    renderRoute(path, signedIn)
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  })

  it('sends signed-out visitors from a protected page to log in', async () => {
    const { router } = renderRoute('/settings')
    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?redirectTo=%2Fsettings')
  })

  it('sends signed-in users away from the log-in page', async () => {
    renderRoute('/login', signedIn)
    expect(await screen.findByRole('heading', { level: 1, name: /welcome back, alex/i })).toBeInTheDocument()
  })

  it('shows a not-found state for an unknown group', async () => {
    renderRoute('/groups/does-not-exist', signedIn)
    expect(await screen.findByRole('heading', { name: 'Community not found' })).toBeInTheDocument()
  })

  it('shows a join prompt instead of posts to non-members', async () => {
    renderRoute('/groups/group-4', signedIn)
    expect(await screen.findByRole('heading', { name: 'Join to see the discussion' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Latest discussions' })).not.toBeInTheDocument()
  })

  it('navigates from the dashboard into a group', async () => {
    const { user } = renderRoute('/dashboard', signedIn)
    const groups = await screen.findByRole('list')
    await user.click(within(groups).getByRole('link', { name: 'Georgia Institute of Technology' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Georgia Institute of Technology' })).toBeInTheDocument()
  })
})
