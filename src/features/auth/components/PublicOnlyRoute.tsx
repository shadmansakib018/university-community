import { Navigate, Outlet, useSearchParams } from 'react-router'
import { sanitizeRedirect } from '../redirect'
import { useAuth } from '../useAuth'
import { AuthLoading } from './AuthLoading'

/** Landing, sign-up, log-in and forgot-password: signed-in users go to `redirectTo` or the dashboard. */
export function PublicOnlyRoute() {
  const { isLoading, session } = useAuth()
  const [searchParams] = useSearchParams()

  if (isLoading) return <AuthLoading />
  if (session) return <Navigate to={sanitizeRedirect(searchParams.get('redirectTo'))} replace />
  return <Outlet />
}
