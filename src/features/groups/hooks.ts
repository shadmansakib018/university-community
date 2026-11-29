import { useState } from 'react'
import { toast } from 'sonner'
import { useCurrentUser } from '@/features/auth/useAuth'
import { getErrorMessage } from '@/lib/errors'
import { joinGroup, leaveGroup } from './api'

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
