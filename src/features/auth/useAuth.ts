import { useContext } from 'react'
import type { CurrentUser } from '@/features/profile/types'
import { AuthContext, type AuthState } from './AuthContext'

export function useAuth(): AuthState {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>.')
  return auth
}

/** The signed-in user. Only use below <RequireAuth>, which guarantees one exists. */
export function useCurrentUser(): CurrentUser {
  const { user } = useAuth()
  if (!user) throw new Error('useCurrentUser must be used inside <RequireAuth>.')
  return user
}
