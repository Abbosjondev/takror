import type { AppInfo, Settings, Space } from '@shared/types'

interface SettingsPageProps {
  settings: Settings
  appInfo: AppInfo | null
  spaces: Space[]
  onUpdate: (updates: Partial<Settings>) => void
  onEditSpace: (space: Space) => void
  onExport: (spaceId: number) => void
  onImport: () => void
  onOpenDbFolder: () => void
  onReset: () => void
}

const limits = [30, 60, 90, 120]

/**
 * Settings view for app configuration.
 */
export function SettingsPage({
  settings,
  appInfo,
  spaces,
  onUpdate,
  onEditSpace,
  onExport,
  onImport,
  onOpenDbFolder,
  onReset,
}: SettingsPageProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h2 className="text-lg font-semibold">Sozlamalar</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase text-text-muted">Theme</p>
            <div className="mt-2 flex gap-2">
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <button
                  key={mode}
                  className={`rounded-md border px-3 py-2 text-xs ${
                    settings.theme === mode
                      ? 'border-accent bg-accent-subtle text-accent'
                      : 'border-border text-text-secondary'
                  }`}
                  onClick={() => onUpdate({ theme: mode })}
                >
                  {mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-muted">Default Space</p>
            <select
              className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
              value={settings.defaultSpaceId ?? ''}
              onChange={(event) =>
                onUpdate({ defaultSpaceId: event.target.value ? Number(event.target.value) : null })
              }
            >
              <option value="">Barcha</option>
              {spaces.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-muted">Daily limit</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {limits.map((limit) => (
                <button
                  key={limit}
                  className={`rounded-md border px-3 py-2 text-xs ${
                    settings.dailyLimitMinutes === limit
                      ? 'border-accent bg-accent-subtle text-accent'
                      : 'border-border text-text-secondary'
                  }`}
                  onClick={() => onUpdate({ dailyLimitMinutes: limit })}
                >
                  {limit} min
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-muted">Retention</p>
            <div className="mt-2">
              <input
                type="range"
                min={80}
                max={95}
                value={Math.round(settings.requestedRetention * 100)}
                onChange={(event) =>
                  onUpdate({ requestedRetention: Number(event.target.value) / 100 })
                }
                className="w-full"
              />
              <p className="mt-1 text-xs text-text-muted">
                {Math.round(settings.requestedRetention * 100)}%
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-text-muted">Streak freeze</p>
            <button
              className={`mt-2 rounded-md border px-3 py-2 text-xs ${
                settings.streakFreeze
                  ? 'border-accent bg-accent-subtle text-accent'
                  : 'border-border text-text-secondary'
              }`}
              onClick={() => onUpdate({ streakFreeze: !settings.streakFreeze })}
            >
              {settings.streakFreeze ? 'Yoqilgan' : 'O\'chirilgan'}
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h3 className="text-sm font-semibold">Import / Export</h3>
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
          <select
            className="w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm md:max-w-xs"
            defaultValue=""
            onChange={(event) => {
              const value = event.target.value
              if (value) {
                onExport(Number(value))
                event.currentTarget.value = ''
              }
            }}
          >
            <option value="">Space eksport qilish</option>
            {spaces.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
          <button
            className="rounded-md border border-border px-4 py-2 text-sm text-text-secondary hover:bg-bg-tertiary"
            onClick={onImport}
          >
            Import qilish
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h3 className="text-sm font-semibold">Spaces</h3>
        <div className="mt-4 space-y-2">
          {spaces.map((space) => (
            <div
              key={space.id}
              className="flex items-center justify-between rounded-md border border-border px-4 py-2"
            >
              <div className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: space.color }} />
                <span>{space.name}</span>
              </div>
              <button
                className="rounded-md border border-border px-3 py-1 text-xs text-text-secondary hover:bg-bg-tertiary"
                onClick={() => onEditSpace(space)}
              >
                Tahrirlash
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h3 className="text-sm font-semibold">Ma'lumotlar</h3>
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="text-sm text-text-secondary">
            <p>Database: {appInfo?.databasePath ?? '-'}</p>
            <p>Version: {appInfo?.appVersion ?? '-'}</p>
          </div>
          <button
            className="rounded-md border border-border px-4 py-2 text-sm text-text-secondary hover:bg-bg-tertiary"
            onClick={onOpenDbFolder}
          >
            Open folder
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h3 className="text-sm font-semibold">Haqida</h3>
        <p className="mt-3 text-sm text-text-secondary">
          Takror FSRS-6 algoritmidan foydalanadi. Har bir item uchun qiyinchilik, barqarorlik va
          qayta eslash ehtimoli hisoblanadi. Shuning uchun takrorlar eng mos vaqtda chiqadi.
        </p>
      </section>

      <section className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h3 className="text-sm font-semibold text-priority-p1">Danger zone</h3>
        <button
          className="mt-4 rounded-md border border-priority-p1 px-4 py-2 text-sm text-priority-p1 hover:bg-bg-tertiary"
          onClick={onReset}
        >
          Barcha ma'lumotlarni o'chirish
        </button>
      </section>
    </div>
  )
}
