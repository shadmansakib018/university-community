import { Navigate, Outlet, useLocation } from 'react-router'
import { ErrorState } from '@/components/shared/ErrorState'
import { loginUrlFor } from '../redirect'
import { useAuth } from '../useAuth'
import { AuthLoading } from './AuthLoading'

/** Route guard for signed-in pages. UX only: the database enforces access with RLS. */
export function RequireAuth() {
  const { isLoading, session, user, profileError, signedOutByUser, reloadProfile } = useAuth()
  const location = useLocation()

  if (isLoading) return <AuthLoading className="min-h-svh" />

  if (!session) {
    const target = signedOutByUser ? '/' : loginUrlFor(`${location.pathname}${location.search}${location.hash}`)
    return <Navigate to={target} replace />
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <ErrorState title="Couldn’t load your account" message={profileError ?? undefined} onRetry={reloadProfile} />
      </div>
    )
  }

  return <Outlet />
}
