import type { Space } from '@shared/types'

export interface FilterState {
  spaceIds: number[]
  priorities: number[]
  status: 'active' | 'mastered' | 'overdue' | null
  sort: 'due' | 'priority' | 'created' | 'title'
}

interface FilterPanelProps {
  spaces: Space[]
  state: FilterState
  onChange: (next: FilterState) => void
}

const priorities = [
  { value: 1, label: 'P1', color: 'bg-priority-p1' },
  { value: 2, label: 'P2', color: 'bg-priority-p2' },
  { value: 3, label: 'P3', color: 'bg-priority-p3' },
  { value: 4, label: 'P4', color: 'bg-priority-p4' },
]

/**
 * Filter panel for Today view.
 */
export function FilterPanel({ spaces, state, onChange }: FilterPanelProps) {
  return (
    <div className="rounded-lg border border-border bg-bg-primary p-4 shadow-card">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase text-text-muted">Space</p>
          <div className="mt-2 space-y-2">
            {spaces.map((space) => {
              const checked = state.spaceIds.includes(space.id)
              return (
                <label key={space.id} className="flex items-center gap-2 text-sm text-text-secondary">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => {
                      const next = event.target.checked
                        ? [...state.spaceIds, space.id]
                        : state.spaceIds.filter((id) => id !== space.id)
                      onChange({ ...state, spaceIds: next })
                    }}
                  />
                  {space.name}
                </label>
              )
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-text-muted">Priority</p>
          <div className="mt-2 space-y-2">
            {priorities.map((priority) => {
              const checked = state.priorities.includes(priority.value)
              return (
                <label key={priority.value} className="flex items-center gap-2 text-sm text-text-secondary">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => {
                      const next = event.target.checked
                        ? [...state.priorities, priority.value]
                        : state.priorities.filter((value) => value !== priority.value)
                      onChange({ ...state, priorities: next })
                    }}
                  />
                  <span className={`h-2 w-2 rounded-full ${priority.color}`} />
                  {priority.label}
                </label>
              )
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-text-muted">Status</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {['active', 'mastered', 'overdue'].map((value) => (
              <button
                key={value}
                className={`rounded-md border px-3 py-2 text-xs ${
                  state.status === value
                    ? 'border-accent bg-accent-subtle text-accent'
                    : 'border-border text-text-secondary'
                }`}
                onClick={() => onChange({ ...state, status: state.status === value ? null : (value as any) })}
              >
                {value === 'active' ? 'Active' : value === 'mastered' ? "O'zlashtirilgan" : 'Kechikkan'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-text-muted">Sort</p>
          <select
            className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
            value={state.sort}
            onChange={(event) =>
              onChange({ ...state, sort: event.target.value as FilterState['sort'] })
            }
          >
            <option value="due">Next due date</option>
            <option value="priority">Priority</option>
            <option value="created">Date added</option>
            <option value="title">Title</option>
          </select>
        </div>
      </div>
    </div>
  )
}
