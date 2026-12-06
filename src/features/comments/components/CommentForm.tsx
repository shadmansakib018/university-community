import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { FormTextField } from '@/components/shared/FormTextField'
import { Button } from '@/components/ui/button'
import { createCommentSchema, type CreateCommentValues } from '../schemas'

type CommentFormProps = {
  /** Resolve to clear the form; throw to keep the draft for another try. */
  onSubmit: (values: CreateCommentValues) => Promise<void>
}

export function CommentForm({ onSubmit }: CommentFormProps) {
  const form = useForm<CreateCommentValues>({
    resolver: zodResolver(createCommentSchema),
    defaultValues: { body: '' },
  })

  const handleValid = async (values: CreateCommentValues) => {
    try {
      await onSubmit(values)
      form.reset()
    } catch {
      // The parent shows the error; keep the draft.
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(handleValid)} className="space-y-3">
      <FormTextField
        control={form.control}
        name="body"
        label="Add a comment"
        hideLabel
        multiline
        rows={3}
        placeholder="Share your answer or experience…"
      />
      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Posting…' : 'Comment'}
        </Button>
      </div>
    </form>
  )
}
