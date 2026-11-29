import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from './errors'

type Result<T> = {
  load: () => Promise<T>
  reloadCount: number
  data: T | undefined
  error: string | null
}

/**
 * Runs `load` (memoize it with useCallback) and tracks data / loading / error.
 * A new `load` or `reload()` starts a fresh request; stale responses are ignored.
 * `setData` updates the cached value after a mutation without refetching.
 */
export function useAsyncData<T>(load: () => Promise<T>) {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)

  useEffect(() => {
    let isCurrent = true
    load().then(
      (data) => {
        if (isCurrent) setResult({ load, reloadCount, data, error: null })
      },
      (error: unknown) => {
        if (isCurrent) setResult({ load, reloadCount, data: undefined, error: getErrorMessage(error) })
      },
    )
    return () => {
      isCurrent = false
    }
  }, [load, reloadCount])

  const isFresh = result !== null && result.load === load && result.reloadCount === reloadCount

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])
  const setData = useCallback(
    (update: (current: T) => T) =>
      setResult((current) =>
        current && current.data !== undefined ? { ...current, data: update(current.data) } : current,
      ),
    [],
  )

  return {
    data: isFresh ? result.data : undefined,
    error: isFresh ? result.error : null,
    isLoading: !isFresh,
    reload,
    setData,
  }
}

/** `value`, updated only after it stops changing for `delayMs`. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}
