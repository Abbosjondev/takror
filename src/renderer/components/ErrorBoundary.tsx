import { AlertTriangle } from 'lucide-react'
import { ErrorBoundary as ReactErrorBoundary } from 'react-error-boundary'
import type { ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

function ErrorFallback({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-secondary text-text-primary">
      <div className="w-full max-w-lg rounded-lg bg-bg-primary p-8 shadow-card">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-accent-subtle p-2 text-accent">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-semibold">Biror xatolik yuz berdi</h2>
        </div>
        <p className="mt-3 text-sm text-text-secondary">{error.message}</p>
        <button
          className="mt-6 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          onClick={resetErrorBoundary}
        >
          Qayta urinib ko'rish
        </button>
      </div>
    </div>
  )
}

/**
 * Global error boundary for the renderer process.
 */
export function ErrorBoundary({ children }: ErrorBoundaryProps) {
  return (
    <ReactErrorBoundary fallbackRender={({ error, resetErrorBoundary }) => (
      <ErrorFallback error={error} resetErrorBoundary={resetErrorBoundary} />
    )}>
      {children}
    </ReactErrorBoundary>
  )
}
