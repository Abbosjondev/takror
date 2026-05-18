import { Plus } from 'lucide-react'

interface FloatingActionButtonProps {
  onClick: () => void
}

/**
 * Floating action button for adding items.
 */
export function FloatingActionButton({ onClick }: FloatingActionButtonProps) {
  return (
    <button
      className="fixed bottom-8 right-8 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg hover:bg-accent-hover"
      onClick={onClick}
    >
      <Plus className="h-6 w-6" />
    </button>
  )
}
