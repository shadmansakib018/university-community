import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormTextField } from '@/components/shared/FormTextField'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { getErrorMessage } from '@/lib/errors'
import { signIn } from '../api'
import { AuthCard } from '../components/AuthCard'
import { TextLink } from '../components/TextLink'
import { logInSchema, type LogInValues } from '../schemas'

export function LoginPage() {
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<LogInValues>({
    resolver: zodResolver(logInSchema),
    defaultValues: { email: '', password: '' },
  })

  // On success PublicOnlyRoute sees the new session and redirects to ?redirectTo (sanitized).
  const onSubmit = async (values: LogInValues) => {
    setFormError(null)
    try {
      await signIn(values.email, values.password)
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      description="Log in to catch up with your university communities."
      footer={
        <span>
          New here? <TextLink to="/signup">Create an account</TextLink>
        </span>
      }
    >
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup>
          {formError && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          )}
          <FormTextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
          <FormTextField control={form.control} name="password" label="Password" type="password" autoComplete="current-password" />
          <div className="-mt-2 text-right text-sm">
            <TextLink to="/forgot-password">Forgot your password?</TextLink>
          </div>
          <Button type="submit" size="lg" className="h-10 w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Logging in…' : 'Log in'}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
