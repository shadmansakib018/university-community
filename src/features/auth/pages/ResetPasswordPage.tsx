import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormTextField } from '@/components/shared/FormTextField'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { getErrorMessage } from '@/lib/errors'
import { updatePassword } from '../api'
import { AuthCard } from '../components/AuthCard'
import { AuthLoading } from '../components/AuthLoading'
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas'
import { useAuth } from '../useAuth'

/** Opened from the reset email. The link signs the user in, so a session is required. */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const { isLoading, session } = useAuth()
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  const onSubmit = async (values: ResetPasswordValues) => {
    try {
      await updatePassword(values.password)
      toast.success('Password updated')
      navigate('/dashboard', { replace: true })
    } catch (error) {
      toast.error('Couldn’t update your password', { description: getErrorMessage(error) })
    }
  }

  if (isLoading) return <AuthLoading />

  if (!session) {
    return (
      <AuthCard
        title="Link expired"
        description="This password reset link is invalid or has expired. Request a new one to continue."
      >
        <Button asChild size="lg" className="h-10 w-full">
          <Link to="/forgot-password">Request a new link</Link>
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Choose a new password" description="Use at least 8 characters.">
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup>
          <FormTextField control={form.control} name="password" label="New password" type="password" autoComplete="new-password" />
          <FormTextField control={form.control} name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" />
          <Button type="submit" size="lg" className="h-10 w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Updating…' : 'Update password'}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
