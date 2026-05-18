import { useMemo, useState } from 'react'
import { ArrowRight, Sparkles } from 'lucide-react'
import type { ItemInput, SpaceInput } from '@shared/ipc'
import { ICON_OPTIONS, iconMap } from '@renderer/utils/icons'

const PRESET_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899']

const weekdays = [
  { label: 'Du', value: 1 },
  { label: 'Se', value: 2 },
  { label: 'Ch', value: 3 },
  { label: 'Pa', value: 4 },
  { label: 'Ju', value: 5 },
  { label: 'Sh', value: 6 },
  { label: 'Ya', value: 7 },
]

interface OnboardingPageProps {
  onComplete: () => void
  onCreateSpace: (input: SpaceInput) => Promise<{ id: number }>
  onCreateItem: (input: ItemInput) => Promise<void>
}

/**
 * First-launch onboarding flow.
 */
export function OnboardingPage({ onComplete, onCreateSpace, onCreateItem }: OnboardingPageProps) {
  const [step, setStep] = useState(0)
  const [spaceId, setSpaceId] = useState<number | null>(null)
  const [spaceName, setSpaceName] = useState('')
  const [spaceColor, setSpaceColor] = useState(PRESET_COLORS[4])
  const [spaceIcon, setSpaceIcon] = useState('Book')
  const [activeDays, setActiveDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [iconQuery, setIconQuery] = useState('')

  const [itemTitle, setItemTitle] = useState('')
  const [itemDescription, setItemDescription] = useState('')
  const [itemPriority, setItemPriority] = useState(3)
  const [itemMinutes, setItemMinutes] = useState(15)

  const filteredIcons = useMemo(() => {
    return ICON_OPTIONS.filter((name) => name.toLowerCase().includes(iconQuery.toLowerCase()))
  }, [iconQuery])

  const toggleDay = (value: number) => {
    setActiveDays((days) =>
      days.includes(value) ? days.filter((day) => day !== value) : [...days, value],
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-secondary p-6">
      <div className="w-full max-w-3xl rounded-lg bg-bg-primary p-8 shadow-modal">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent-subtle text-accent">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs uppercase text-text-muted">Takror</p>
              <p className="text-lg font-semibold">Boshlash</p>
            </div>
          </div>
          <button className="text-sm text-text-muted" onClick={onComplete}>
            Skip
          </button>
        </div>

        {step === 0 && (
          <div className="mt-8 space-y-6">
            <h2 className="text-2xl font-semibold">Bilimlarni mustahkamlashni boshlaymiz</h2>
            <p className="text-sm text-text-secondary">
              Takror sizga aniq vaqtda takrorlashni eslatadi. 3 qadamda tayyormiz.
            </p>
            <button
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
              onClick={() => setStep(1)}
            >
              Boshlash
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="mt-8 space-y-6">
            <h2 className="text-xl font-semibold">Birinchi space yarating</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-semibold uppercase text-text-muted">Nomi</label>
                <input
                  className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
                  value={spaceName}
                  onChange={(event) => setSpaceName(event.target.value)}
                  placeholder="Masalan: Biologiya"
                />
                <label className="mt-4 block text-xs font-semibold uppercase text-text-muted">Rang</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PRESET_COLORS.map((preset) => (
                    <button
                      key={preset}
                      className={`h-8 w-8 rounded-full border-2 ${
                        preset === spaceColor ? 'border-text-primary' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: preset }}
                      onClick={() => setSpaceColor(preset)}
                    />
                  ))}
                </div>
                <label className="mt-4 block text-xs font-semibold uppercase text-text-muted">Faol kunlar</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {weekdays.map((day) => (
                    <button
                      key={day.value}
                      className={`rounded-md border px-3 py-2 text-xs ${
                        activeDays.includes(day.value)
                          ? 'border-accent bg-accent-subtle text-accent'
                          : 'border-border text-text-secondary'
                      }`}
                      onClick={() => toggleDay(day.value)}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-text-muted">Icon</label>
                <input
                  className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
                  value={iconQuery}
                  onChange={(event) => setIconQuery(event.target.value)}
                  placeholder="Ikonani qidirish"
                />
                <div className="mt-3 grid max-h-52 grid-cols-6 gap-2 overflow-y-auto">
                  {filteredIcons.map((iconName) => {
                    const Icon = iconMap[iconName]
                    return (
                      <button
                        key={iconName}
                        className={`flex h-10 items-center justify-center rounded-md border ${
                          iconName === spaceIcon
                            ? 'border-accent bg-accent-subtle text-accent'
                            : 'border-border'
                        }`}
                        onClick={() => setSpaceIcon(iconName)}
                      >
                        <Icon className="h-5 w-5" />
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={onComplete}>
                Skip
              </button>
              <button
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
                onClick={async () => {
                  const created = await onCreateSpace({
                    name: spaceName || 'Yangi Space',
                    color: spaceColor,
                    icon: spaceIcon,
                    activeDays,
                  })
                  setSpaceId(created.id)
                  setStep(2)
                }}
              >
                Davom etish
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-8 space-y-6">
            <h2 className="text-xl font-semibold">Birinchi item qo'shing</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-semibold uppercase text-text-muted">Sarlavha</label>
                <input
                  className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
                  value={itemTitle}
                  onChange={(event) => setItemTitle(event.target.value)}
                  placeholder="Masalan: DNA tuzilishi"
                />
                <label className="mt-4 block text-xs font-semibold uppercase text-text-muted">Izoh</label>
                <textarea
                  className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
                  value={itemDescription}
                  onChange={(event) => setItemDescription(event.target.value)}
                  placeholder="Qayerdan, qancha, qachon o'qidingiz..."
                  rows={3}
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-text-muted">Priority</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map((value) => (
                    <button
                      key={value}
                      className={`rounded-md border px-3 py-2 text-xs ${
                        itemPriority === value
                          ? 'border-accent bg-accent-subtle text-accent'
                          : 'border-border text-text-secondary'
                      }`}
                      onClick={() => setItemPriority(value)}
                    >
                      P{value}
                    </button>
                  ))}
                </div>

                <label className="mt-4 block text-xs font-semibold uppercase text-text-muted">Vaqt</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[5, 15, 30, 45, 60].map((minutes) => (
                    <button
                      key={minutes}
                      className={`rounded-md border px-3 py-2 text-xs ${
                        itemMinutes === minutes
                          ? 'border-accent bg-accent-subtle text-accent'
                          : 'border-border text-text-secondary'
                      }`}
                      onClick={() => setItemMinutes(minutes)}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={onComplete}>
                Skip
              </button>
              <button
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
                onClick={async () => {
                  if (!spaceId) {
                    onComplete()
                    return
                  }
                  await onCreateItem({
                    spaceId,
                    title: itemTitle || 'Yangi item',
                    description: itemDescription || null,
                    priority: itemPriority,
                    estimatedMinutes: itemMinutes,
                  })
                  onComplete()
                }}
              >
                Yakunlash
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
