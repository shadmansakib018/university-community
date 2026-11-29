import type { Session } from '@supabase/supabase-js'
import { createContext } from 'react'
import type { CurrentUser, PublicProfile } from '@/features/profile/types'

export type AuthState = {
  /** True until the initial session (and, if signed in, the profile) has loaded. */
  isLoading: boolean
  session: Session | null
  /** Session + profile. Null when signed out or when the profile failed to load. */
  user: CurrentUser | null
  profileError: string | null
  /** True after an explicit sign-out, so guards send the user home instead of to /login. */
  signedOutByUser: boolean
  reloadProfile: () => void
  /** Replace the cached profile after the user edits it. */
  setProfile: (profile: PublicProfile) => void
}

export const AuthContext = createContext<AuthState | null>(null)
