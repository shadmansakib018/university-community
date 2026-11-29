import { Search, SearchX } from 'lucide-react'
import { useCallback, useId, useState } from 'react'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { LoadingState } from '@/components/shared/LoadingState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCurrentUser } from '@/features/auth/useAuth'
import { getMyGroupIds } from '@/features/groups/api'
import { useMembershipActions } from '@/features/groups/hooks'
import { useAsyncData, useDebouncedValue } from '@/lib/useAsyncData'
import { SEARCH_RESULT_LIMIT, searchUniversities } from '../api'
import { UniversityResult } from '../components/UniversityResult'
import { MIN_SEARCH_LENGTH, normalizeSearchTerm } from '../search'

const SEARCH_DELAY_MS = 300

export function DiscoverPage() {
  const searchId = useId()
  const user = useCurrentUser()
  const [term, setTerm] = useState('')

  const normalizedTerm = normalizeSearchTerm(term)
  const searchTerm = useDebouncedValue(normalizedTerm, SEARCH_DELAY_MS)
  const isSearching = searchTerm.length >= MIN_SEARCH_LENGTH

  const search = useAsyncData(
    useCallback(() => (isSearching ? searchUniversities(searchTerm) : Promise.resolve([])), [isSearching, searchTerm]),
  )
  const memberships = useAsyncData(useCallback(() => getMyGroupIds(user.id), [user.id]))
  const { setData: setMemberships } = memberships

  const membership = useMembershipActions((groupId, isMember) =>
    setMemberships((current) => {
      const next = new Set(current)
      if (isMember) next.add(groupId)
      else next.delete(groupId)
      return next
    }),
  )

  const results = search.data ?? []
  const joinedIds = memberships.data ?? new Set<string>()

  const renderResults = () => {
    if (!isSearching) {
      return (
        <EmptyState
          icon={Search}
          title="Find your university"
          description="Search by name to find a US university and join its student community."
        />
      )
    }
    if (search.error || memberships.error) {
      return (
        <ErrorState
          message={search.error ?? memberships.error ?? undefined}
          onRetry={() => {
            search.reload()
            memberships.reload()
          }}
        />
      )
    }
    if (search.isLoading || memberships.isLoading) return <LoadingState label="Searching universities…" />
    if (results.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title="No universities found"
          description="Check the spelling or try a shorter part of the name."
        />
      )
    }
    return (
      <ul className="space-y-3">
        {results.map((group) => (
          <li key={group.id}>
            <UniversityResult
              university={group.university}
              groupId={group.id}
              isMember={joinedIds.has(group.id)}
              isPending={membership.isPending(group.id)}
              onJoin={() => membership.join(group.id, group.university.name)}
              onLeave={() => membership.leave(group.id, group.university.name)}
            />
          </li>
        ))}
      </ul>
    )
  }

  const resultsHeading = () => {
    if (!isSearching || search.isLoading || search.error) return 'Search results'
    const count = results.length
    const label = `${count} ${count === 1 ? 'result' : 'results'} for “${searchTerm}”`
    return count === SEARCH_RESULT_LIMIT ? `Top ${count} results for “${searchTerm}”. Type more to narrow down.` : label
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Discover universities"
        description="Search for a US university and join its student community."
      />

      <div className="space-y-2">
        <Label htmlFor={searchId} className="sr-only">
          Search universities by name
        </Label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id={searchId}
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search by university name, e.g. Michigan"
            maxLength={100}
            autoComplete="off"
            className="h-12 rounded-xl bg-card pl-11 text-base"
          />
        </div>
        {normalizedTerm.length > 0 && normalizedTerm.length < MIN_SEARCH_LENGTH && (
          <p className="text-sm text-muted-foreground">Type at least {MIN_SEARCH_LENGTH} characters to search.</p>
        )}
      </div>

      <section aria-labelledby="results-heading" className="space-y-4">
        <h2 id="results-heading" className="text-sm font-medium text-muted-foreground" aria-live="polite">
          {resultsHeading()}
        </h2>
        {renderResults()}
      </section>
    </div>
  )
}
