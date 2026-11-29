import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getProfile } from '@/features/profile/api'
import type { CurrentUser, PublicProfile } from '@/features/profile/types'
import { getErrorMessage } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import { AuthContext, type AuthState } from './AuthContext'

type ProfileResult = {
  userId: string
  profile: PublicProfile | null
  error: string | null
}

/** Holds the Supabase session and the signed-in user's profile. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isSessionLoaded, setIsSessionLoaded] = useState(false)
  const [signedOutByUser, setSignedOutByUser] = useState(false)
  const [profileResult, setProfileResult] = useState<ProfileResult | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    // Fires INITIAL_SESSION right away, then every sign-in, sign-out and token refresh.
    // Only set state here: calling other supabase methods inside this callback can deadlock.
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      setIsSessionLoaded(true)
      if (event === 'SIGNED_OUT') setSignedOutByUser(true)
      if (event === 'SIGNED_IN') setSignedOutByUser(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id ?? null

  useEffect(() => {
    if (!userId) return
    let isCurrent = true
    getProfile(userId).then(
      (profile) => {
        if (!isCurrent) return
        setProfileResult({
          userId,
          profile,
          error: profile ? null : 'We couldn’t find your profile.',
        })
      },
      (error: unknown) => {
        if (isCurrent) setProfileResult({ userId, profile: null, error: getErrorMessage(error) })
      },
    )
    return () => {
      isCurrent = false
    }
  }, [userId, reloadCount])

  const reloadProfile = useCallback(() => {
    setProfileResult(null)
    setReloadCount((count) => count + 1)
  }, [])

  const setProfile = useCallback((profile: PublicProfile) => {
    setProfileResult({ userId: profile.id, profile, error: null })
  }, [])

  const value = useMemo<AuthState>(() => {
    const result = userId && profileResult?.userId === userId ? profileResult : null
    const user: CurrentUser | null =
      session && result?.profile
        ? { ...result.profile, email: session.user.email ?? '', createdAt: session.user.created_at }
        : null

    return {
      isLoading: !isSessionLoaded || (userId !== null && result === null),
      session,
      user,
      profileError: result?.error ?? null,
      signedOutByUser,
      reloadProfile,
      setProfile,
    }
  }, [isSessionLoaded, session, userId, profileResult, signedOutByUser, reloadProfile, setProfile])

  return <AuthContext value={value}>{children}</AuthContext>
}
