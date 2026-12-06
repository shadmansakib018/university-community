import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { useCurrentUser } from '@/features/auth/useAuth'
import { getErrorMessage } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'
import { getGroup, isGroupMember, joinGroup, leaveGroup } from './api'

/** A group plus whether the signed-in user belongs to it; join / leave update `isMember` in place. */
export function useGroupWithMembership(groupId: string) {
  const user = useCurrentUser()
  const result = useAsyncData(
    useCallback(async () => {
      const [group, isMember] = await Promise.all([getGroup(groupId), isGroupMember(groupId, user.id)])
      return { group, isMember }
    }, [groupId, user.id]),
  )
  const { setData } = result
  const membership = useMembershipActions((_, isMember) => setData((current) => ({ ...current, isMember })))
  return { ...result, membership }
}

/**
 * Join / leave with per-group pending state and toasts.
 * `onChange` runs after the database confirms, so the UI never shows a membership it doesn't have.
 */
export function useMembershipActions(onChange: (groupId: string, isMember: boolean) => void) {
  const user = useCurrentUser()
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set())

  const setPending = (groupId: string, isPending: boolean) =>
    setPendingIds((current) => {
      const next = new Set(current)
      if (isPending) next.add(groupId)
      else next.delete(groupId)
      return next
    })

  const run = async (groupId: string, universityName: string, join: boolean) => {
    setPending(groupId, true)
    try {
      if (join) await joinGroup(groupId)
      else await leaveGroup(groupId, user.id)
      onChange(groupId, join)
      toast.success(join ? `Joined ${universityName}` : `Left ${universityName}`)
    } catch (error) {
      toast.error(join ? 'Couldn’t join this community' : 'Couldn’t leave this community', {
        description: getErrorMessage(error),
      })
    } finally {
      setPending(groupId, false)
    }
  }

  return {
    isPending: (groupId: string) => pendingIds.has(groupId),
    join: (groupId: string, universityName: string) => run(groupId, universityName, true),
    leave: (groupId: string, universityName: string) => run(groupId, universityName, false),
  }
}
