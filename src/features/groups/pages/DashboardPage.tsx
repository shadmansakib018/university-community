import { Compass, School } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { LoadingState } from '@/components/shared/LoadingState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/features/auth/useAuth'
import { useAsyncData } from '@/lib/useAsyncData'
import { getMyGroups } from '../api'
import { GroupCard } from '../components/GroupCard'

export function DashboardPage() {
  const user = useCurrentUser()
  const firstName = user.displayName.split(' ')[0]
  const { data: groups, error, isLoading, reload } = useAsyncData(
    useCallback(() => getMyGroups(user.id), [user.id]),
  )

  const discoverButton = (
    <Button asChild size="lg">
      <Link to="/discover">
        <Compass aria-hidden="true" />
        Discover universities
      </Link>
    </Button>
  )

  const renderGroups = () => {
    if (error) return <ErrorState message={error} onRetry={reload} />
    if (isLoading || !groups) return <LoadingState label="Loading your communities…" />
    if (groups.length === 0) {
      return (
        <EmptyState
          icon={School}
          title="You haven’t joined any communities yet"
          description="Find the universities you’re attending or considering and join their student communities."
          action={discoverButton}
        />
      )
    }
    return (
      <section aria-labelledby="my-communities-heading" className="space-y-4">
        <h2 id="my-communities-heading" className="text-sm font-medium text-muted-foreground">
          My communities ({groups.length})
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <li key={group.id}>
              <GroupCard group={group} />
            </li>
          ))}
        </ul>
      </section>
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Your university communities, all in one place."
        actions={groups && groups.length > 0 ? discoverButton : undefined}
      />
      {renderGroups()}
    </div>
  )
}
