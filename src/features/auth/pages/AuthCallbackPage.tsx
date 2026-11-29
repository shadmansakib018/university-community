import { CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { AuthCard } from '../components/AuthCard'
import { AuthLoading } from '../components/AuthLoading'
import { useAuth } from '../useAuth'

/** Landing page for the email-confirmation link. supabase-js reads the session from the URL. */
export function AuthCallbackPage() {
  const { isLoading, session } = useAuth()

  if (isLoading) return <AuthLoading />

  if (!session) {
    return (
      <AuthCard
        title="Link expired"
        description="This confirmation link is invalid or has already been used. Try logging in."
      >
        <Button asChild size="lg" className="h-10 w-full">
          <Link to="/login">Go to log in</Link>
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Email confirmed" description="Your account is ready. Welcome aboard!">
      <div className="flex flex-col items-center gap-6 py-2">
        <CircleCheck className="size-12 text-emerald-600" aria-hidden="true" />
        <Button asChild size="lg" className="h-10 w-full">
          <Link to="/dashboard">Go to your dashboard</Link>
        </Button>
      </div>
    </AuthCard>
  )
}
