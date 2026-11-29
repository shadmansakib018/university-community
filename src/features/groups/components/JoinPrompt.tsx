import { Lock, Plus } from 'lucide-react'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'

type JoinPromptProps = {
  universityName: string
  onJoin: () => void
  isPending?: boolean
}

/** Shown to non-members instead of the feed. */
export function JoinPrompt({ universityName, onJoin, isPending = false }: JoinPromptProps) {
  return (
    <EmptyState
      icon={Lock}
      title="Join to see the discussion"
      description={`Posts and comments in the ${universityName} community are visible to members only.`}
      action={
        <Button size="lg" onClick={onJoin} disabled={isPending}>
          <Plus aria-hidden="true" />
          {isPending ? 'Joining…' : 'Join community'}
        </Button>
      }
    />
  )
}
