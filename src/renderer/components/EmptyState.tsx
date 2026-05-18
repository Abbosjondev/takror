import { Sparkles } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description: string
}

/**
 * Empty state for lists.
 */
export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-bg-primary p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-subtle text-accent">
        <Sparkles className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-text-primary">{title}</h3>
      <p className="text-sm text-text-secondary">{description}</p>
    </div>
  )
}
