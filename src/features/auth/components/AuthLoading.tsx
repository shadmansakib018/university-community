import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Shown while the session is being restored, so pages never flash the wrong state. */
export function AuthLoading({ className }: { className?: string }) {
  return (
    <div role="status" className={cn('flex flex-1 items-center justify-center py-24', className)}>
      <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  )
}
