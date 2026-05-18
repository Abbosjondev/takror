import { ChevronLeft, ChevronRight, LayoutGrid, Settings, Sparkles, Trophy } from 'lucide-react'
import type { Space } from '@shared/types'
import { iconMap } from '@renderer/utils/icons'

interface SidebarProps {
  spaces: Space[]
  activeSpaceId: number | null
  activePage: 'today' | 'mastered' | 'stats' | 'settings'
  collapsed: boolean
  onToggle: () => void
  onSelectSpace: (id: number | null) => void
  onNewSpace: () => void
  onNavigate: (page: SidebarProps['activePage']) => void
}

const navItems = [
  { id: 'today', label: 'Bugun', icon: LayoutGrid },
  { id: 'mastered', label: "O'zlashtirilgan", icon: Trophy },
  { id: 'stats', label: 'Statistika', icon: Sparkles },
  { id: 'settings', label: 'Sozlamalar', icon: Settings },
] as const

/**
 * Sidebar navigation with spaces list.
 */
export function Sidebar({
  spaces,
  activeSpaceId,
  activePage,
  collapsed,
  onToggle,
  onSelectSpace,
  onNewSpace,
  onNavigate,
}: SidebarProps) {
  return (
    <aside
      className={`flex h-full flex-col border-r border-border bg-bg-secondary transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent-subtle text-accent">
            <Sparkles className="h-5 w-5" />
          </div>
          {!collapsed && <span className="text-lg font-semibold">Takror</span>}
        </div>
        <button
          className="rounded-md p-1 text-text-secondary hover:bg-bg-tertiary"
          onClick={onToggle}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="px-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activePage === item.id
          return (
            <button
              key={item.id}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-bg-tertiary text-text-primary'
                  : 'text-text-secondary hover:bg-bg-tertiary'
              }`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon className="h-4 w-4" />
              {!collapsed && <span>{item.label}</span>}
            </button>
          )
        })}
      </nav>

      <div className="mt-6 px-3 text-xs font-semibold uppercase tracking-wide text-text-muted">
        {!collapsed && 'Spaces'}
      </div>

      <div className="mt-3 flex-1 space-y-1 overflow-y-auto px-2">
        <button
          className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
            activeSpaceId === null
              ? 'bg-bg-tertiary text-text-primary'
              : 'text-text-secondary hover:bg-bg-tertiary'
          }`}
          onClick={() => onSelectSpace(null)}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-accent" />
          {!collapsed && <span>Barcha</span>}
        </button>
        {spaces.map((space) => {
          const Icon = iconMap[space.icon] ?? Sparkles
          const isActive = activeSpaceId === space.id
          return (
            <button
              key={space.id}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
                isActive
                  ? 'bg-bg-tertiary text-text-primary'
                  : 'text-text-secondary hover:bg-bg-tertiary'
              }`}
              onClick={() => onSelectSpace(space.id)}
            >
              <span className="flex h-2.5 w-2.5 rounded-full" style={{ backgroundColor: space.color }} />
              <Icon className="h-4 w-4" style={{ color: space.color }} />
              {!collapsed && <span>{space.name}</span>}
            </button>
          )
        })}
      </div>

      <div className="p-3">
        <button
          className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 py-2 text-sm text-text-secondary hover:bg-bg-tertiary"
          onClick={onNewSpace}
        >
          <span>+ {!collapsed && 'Yangi Space'}</span>
        </button>
      </div>
    </aside>
  )
}
